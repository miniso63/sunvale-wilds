// Sunvale Wilds — main loop and game state.
// A complete open-world adventure: cross the valley on foot or by buggy,
// deliver a parcel, gather three Sun Crystals and relight the Ember Beacon.

import {
  WORLD, LANDMARKS, CRYSTALS, BEACON, colliders, nearRoad, inLake, nearRiver, dist,
} from './world.js';
import { makeNpcs, updateNpcs, makeAnimals, updateAnimals, makePickups, makeBuggy, updateBuggy } from './entities.js';
import { DIALOGUE, objective } from './quests.js';
import { attachInput, input, axis, consumePress, endFrame } from './input.js';
import { initAudio, sfx, toggleMute, setEngine, updateMusic } from './audio.js';
import { drawWorld } from './render.js';
import { drawHud, drawStartScreen, drawHelp, drawBigMap, drawSettlement, startButton } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const VIEW_W = canvas.width;
const VIEW_H = canvas.height;
const SOLIDS = colliders();

function freshState() {
  return {
    mode: 'start', // start | play | help | pause | map | settled
    t: 0,
    elapsed: 0,
    timeOfDay: 0.32, // 0 dawn … 0.5 noon … 1 midnight-ish, wraps
    darkness: 0,
    zoom: 0.82,
    player: { x: 2400, y: 2960, dir: 1, angle: -Math.PI / 2, walkPhase: 0, moving: false, vx: 0, vy: 0 },
    buggy: makeBuggy(),
    driving: false,
    npcs: makeNpcs(),
    animals: makeAnimals(),
    pickups: makePickups(),
    stage: 0,
    crystals: new Set(),
    discovered: new Set(['town']),
    berries: 0,
    coins: 0,
    stamina: 1,
    dashCooldown: 0,
    dialogue: null,
    prompt: null,
    toast: null,
    objective: null,
    particles: [],
    beaconLit: false,
    droveMeters: 0,
    mouse: input.mouse,
    frozen: false,
  };
}

let state = freshState();
const cam = { x: 0, y: 0 };

function spawnParticles(x, y, color, n, spread = 90, up = -60) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (0.3 + Math.random() * 0.7) * spread;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp * 0.6 + up * Math.random(),
      size: 3 + Math.random() * 6,
      color,
      life: 0.7 + Math.random() * 0.7,
      maxLife: 1.4,
    });
  }
}

function collide(x, y, radius) {
  // world bounds + solid circles + deep water (the dock and bridge are safe)
  let nx = Math.max(50, Math.min(WORLD.w - 50, x));
  let ny = Math.max(240, Math.min(WORLD.h - 50, y));
  for (const s of SOLIDS) {
    const d = dist(nx, ny, s.x, s.y);
    const min = s.r + radius;
    if (d < min && d > 0.001) {
      nx = s.x + ((nx - s.x) / d) * min;
      ny = s.y + ((ny - s.y) / d) * min;
    }
  }
  const onDock = nx > 3460 && nx < 3710 && ny > 1545 && ny < 1620;
  if (inLake(nx, ny, -26) && !onDock) {
    // push back out of the lake along the shore normal
    const dx = (nx - 4050) / 560, dy = (ny - 1480) / 400;
    const len = Math.hypot(dx, dy) || 1;
    nx = 4050 + (dx / len) * 534;
    ny = 1480 + (dy / len) * 374;
  }
  return { x: nx, y: ny };
}

function startDialogue(lines, onDone) {
  state.dialogue = { lines, index: 0, onDone };
  sfx('talk');
}

function advanceDialogue() {
  if (!state.dialogue) return;
  state.dialogue.index++;
  sfx('talk');
  if (state.dialogue.index >= state.dialogue.lines.length) {
    const done = state.dialogue.onDone;
    state.dialogue = null;
    if (done) done();
  }
}

function nearestInteractable() {
  const p = state.player;
  const spots = [];
  for (const n of state.npcs) {
    spots.push({ kind: 'npc', npc: n, x: n.x, y: n.y, d: dist(p.x, p.y, n.x, n.y), label: `E — Talk to ${n.name}` });
  }
  for (const c of CRYSTALS) {
    if (!state.crystals.has(c.id)) {
      spots.push({ kind: 'crystal', crystal: c, x: c.x, y: c.y, d: dist(p.x, p.y, c.x, c.y), label: `E — Take the ${c.name}` });
    }
  }
  if (state.stage === 3) {
    spots.push({ kind: 'beacon', x: BEACON.x, y: BEACON.y + 60, d: dist(p.x, p.y, BEACON.x, BEACON.y + 60), label: 'E — Light the Ember Beacon ✦' });
  }
  if (!state.driving) {
    spots.push({ kind: 'buggy', x: state.buggy.x, y: state.buggy.y, d: dist(p.x, p.y, state.buggy.x, state.buggy.y), label: 'F — Drive the buggy' });
  }
  spots.sort((a, b) => a.d - b.d);
  return spots.length && spots[0].d < 118 ? spots[0] : null;
}

function interact(spot) {
  if (!spot) return;
  if (spot.kind === 'npc') {
    const id = spot.npc.id;
    if (id === 'mayor' && state.stage === 0) {
      startDialogue(DIALOGUE.mayor, () => {
        state.stage = 1;
        sfx('quest');
        state.toast = { text: 'Quest updated: deliver the parcel', until: state.t + 3.4 };
      });
    } else if (id === 'farmer' && state.stage === 1) {
      startDialogue(DIALOGUE.farmer, () => {
        state.stage = 2;
        sfx('quest');
        state.toast = { text: 'Quest updated: gather 3 Sun Crystals', until: state.t + 3.4 };
      });
    } else if (DIALOGUE[id]) {
      startDialogue(DIALOGUE[id], null);
    }
  } else if (spot.kind === 'crystal') {
    state.crystals.add(spot.crystal.id);
    sfx('crystal');
    spawnParticles(spot.crystal.x, spot.crystal.y - 50, '#ffd166', 34, 130, -90);
    startDialogue(DIALOGUE.crystal, () => {
      if (state.crystals.size >= 3 && state.stage === 2) {
        state.stage = 3;
        sfx('quest');
        state.toast = { text: 'All crystals gathered — to Ember Peak!', until: state.t + 3.6 };
      } else {
        state.toast = { text: `Sun Crystal ${state.crystals.size} of 3`, until: state.t + 3 };
      }
    });
  } else if (spot.kind === 'beacon') {
    state.beaconLit = true;
    state.stage = 4;
    sfx('beacon');
    spawnParticles(BEACON.x, BEACON.y - 140, '#ffd166', 90, 260, -140);
    spawnParticles(BEACON.x, BEACON.y - 140, '#ff8fa3', 50, 200, -110);
    startDialogue(DIALOGUE.beacon, () => { state.mode = 'settled'; });
  }
}

function toggleBuggy() {
  if (state.driving) {
    state.driving = false;
    state.buggy.speed = 0;
    const side = state.buggy.angle + Math.PI / 2;
    const out = collide(state.buggy.x + Math.cos(side) * 78, state.buggy.y + Math.sin(side) * 78, 20);
    state.player.x = out.x;
    state.player.y = out.y;
    sfx('door');
  } else if (dist(state.player.x, state.player.y, state.buggy.x, state.buggy.y) < 130) {
    state.driving = true;
    sfx('door');
    state.toast = { text: 'W/S drive · A/D steer · F hop out', until: state.t + 3 };
  }
}

function update(dt) {
  state.t += dt;
  if (state.mode === 'play') state.elapsed += dt;

  // day cycle: a full day every four minutes, darkness follows the sun
  state.timeOfDay = (state.timeOfDay + dt / 240) % 1;
  const sun = Math.sin(state.timeOfDay * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5;
  state.darkness = Math.max(0, Math.min(1, 1.15 - sun * 1.5));

  updateNpcs(state.npcs, dt, state.t);
  updateAnimals(state.animals, dt, state.t);

  // particles
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 130 * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.beaconLit && Math.random() < 0.5) {
    spawnParticles(BEACON.x, BEACON.y - 150, '#ffd166', 1, 40, -70);
  }

  if (state.mode !== 'play') return;

  // zoom with the wheel
  if (input.wheel) {
    state.zoom = Math.max(0.55, Math.min(1.25, state.zoom - input.wheel * 0.08));
  }

  const p = state.player;
  if (state.driving) {
    const controls = {
      throttle: input.keys.has('KeyW') || input.keys.has('ArrowUp'),
      brake: input.keys.has('KeyS') || input.keys.has('ArrowDown'),
      steer: (input.keys.has('KeyA') || input.keys.has('ArrowLeft') ? -1 : 0) +
             (input.keys.has('KeyD') || input.keys.has('ArrowRight') ? 1 : 0),
    };
    const beforeX = state.buggy.x, beforeY = state.buggy.y;
    updateBuggy(state.buggy, dt, controls, nearRoad(state.buggy.x, state.buggy.y, 52));
    const fixed = collide(state.buggy.x, state.buggy.y, 40);
    if (Math.hypot(fixed.x - state.buggy.x, fixed.y - state.buggy.y) > 26 && Math.abs(state.buggy.speed) > 240) {
      sfx('bump');
      state.buggy.speed *= 0.35;
      spawnParticles(state.buggy.x, state.buggy.y, '#cbbf9f', 12, 90, -40);
    }
    state.buggy.x = fixed.x;
    state.buggy.y = fixed.y;
    state.droveMeters += Math.hypot(state.buggy.x - beforeX, state.buggy.y - beforeY) / 10;
    p.x = state.buggy.x;
    p.y = state.buggy.y;
    p.angle = state.buggy.angle;
    p.dir = Math.cos(state.buggy.angle) >= 0 ? 1 : -1;
    if (Math.abs(state.buggy.speed) > 200 && Math.random() < 0.65) {
      spawnParticles(
        state.buggy.x - Math.cos(state.buggy.angle) * 52,
        state.buggy.y - Math.sin(state.buggy.angle) * 52 + 14,
        'rgba(216,199,160,0.9)', 1, 36, -24,
      );
    }
    setEngine(true, Math.abs(state.buggy.speed) / 640);
  } else {
    setEngine(false, 0);
    const a = axis();
    const wantSprint = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
    const sprinting = wantSprint && state.stamina > 0.02 && (a.x || a.y);
    state.stamina = Math.max(0, Math.min(1,
      state.stamina + (sprinting ? -dt * 0.32 : dt * 0.2)));
    state.dashCooldown = Math.max(0, state.dashCooldown - dt);
    let speed = sprinting ? 395 : 248;
    if (nearRiver(p.x, p.y, 46)) speed *= 0.62; // wading the shallows
    if (consumePress('Space') && state.dashCooldown <= 0 && (a.x || a.y)) {
      p.vx = a.x * 880;
      p.vy = a.y * 880;
      state.dashCooldown = 1.1;
      sfx('dash');
      spawnParticles(p.x, p.y - 10, '#bfe8ff', 14, 70, -30);
    }
    p.vx += (a.x * speed - p.vx) * Math.min(1, dt * 10);
    p.vy += (a.y * speed - p.vy) * Math.min(1, dt * 10);
    const fixed = collide(p.x + p.vx * dt, p.y + p.vy * dt, 20);
    p.x = fixed.x;
    p.y = fixed.y;
    p.moving = Math.hypot(p.vx, p.vy) > 26;
    if (p.moving) {
      p.angle = Math.atan2(p.vy, p.vx);
      if (Math.abs(p.vx) > 18) p.dir = p.vx >= 0 ? 1 : -1;
      p.walkPhase += dt * (sprinting ? 13 : 9.5);
    }
  }

  // pickups
  for (const pk of state.pickups) {
    if (!pk.taken && dist(p.x, p.y, pk.x, pk.y) < 52) {
      pk.taken = true;
      if (pk.kind === 'berry') { state.berries++; state.stamina = Math.min(1, state.stamina + 0.35); }
      else state.coins++;
      sfx('pickup');
      spawnParticles(pk.x, pk.y - 16, pk.kind === 'berry' ? '#ff5d8f' : '#ffd166', 12, 70, -70);
    }
  }

  // landmark discovery
  for (const l of LANDMARKS) {
    if (!state.discovered.has(l.id) && dist(p.x, p.y, l.x, l.y) < 330) {
      state.discovered.add(l.id);
      state.toast = { text: l.name, until: state.t + 3.6 };
      sfx('discover');
      spawnParticles(p.x, p.y - 60, l.color, 22, 110, -80);
    }
  }

  // interaction prompt + keys
  const spot = state.dialogue ? null : nearestInteractable();
  state.prompt = spot ? spot.label : (state.driving ? 'F — Hop out of the buggy' : null);
  if (consumePress('KeyF')) toggleBuggy();
  if (consumePress('KeyE') || input.mouse.clicked) {
    if (state.dialogue) advanceDialogue();
    else if (spot && spot.kind !== 'buggy') interact(spot);
  }
  state.objective = objective(state);
  updateMusic(dt, true);
}

function updateCamera(dt) {
  const lookX = state.driving ? Math.cos(state.buggy.angle) * 130 : state.player.vx * 0.32;
  const lookY = state.driving ? Math.sin(state.buggy.angle) * 90 : state.player.vy * 0.32;
  const tx = state.player.x + lookX - VIEW_W / state.zoom / 2;
  const ty = state.player.y + lookY - VIEW_H / state.zoom / 2;
  const k = state.frozen ? 1 : Math.min(1, dt * 4.2);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  cam.x = Math.max(-120, Math.min(WORLD.w - VIEW_W / state.zoom + 120, cam.x));
  cam.y = Math.max(-160, Math.min(WORLD.h - VIEW_H / state.zoom + 120, cam.y));
}

function handleUiKeys() {
  if (consumePress('KeyV')) {
    const muted = toggleMute();
    state.toast = { text: muted ? 'Sound off' : 'Sound on', until: state.t + 1.8 };
  }
  if (state.mode === 'start') {
    const b = startButton(VIEW_W, VIEW_H);
    const clickedStart = input.mouse.clicked &&
      input.mouse.x >= b.x && input.mouse.x <= b.x + b.w &&
      input.mouse.y >= b.y && input.mouse.y <= b.y + b.h;
    if (consumePress('Enter') || consumePress('Space') || clickedStart) {
      initAudio();
      state.mode = 'play';
      sfx('quest');
      state.toast = { text: 'Sunvale Town — find Mayor Mara', until: state.t + 3.6 };
    }
    return;
  }
  if (consumePress('KeyR') && state.mode !== 'start') {
    const keepZoom = state.zoom;
    state = freshState();
    state.mode = 'play';
    state.zoom = keepZoom;
    state.objective = objective(state);
    return;
  }
  if (state.mode === 'play') {
    if (consumePress('KeyM')) state.mode = 'map';
    else if (consumePress('KeyH')) state.mode = 'help';
    else if (consumePress('KeyP') || consumePress('Escape')) state.mode = 'pause';
  } else if (state.mode === 'map') {
    if (consumePress('KeyM') || consumePress('Escape') || consumePress('KeyE')) state.mode = 'play';
  } else if (state.mode === 'help' || state.mode === 'pause') {
    if (consumePress('KeyH') || consumePress('KeyP') || consumePress('Escape') || consumePress('Enter')) state.mode = 'play';
  } else if (state.mode === 'settled') {
    if (consumePress('KeyE') || consumePress('Enter') || input.mouse.clicked) state.mode = 'play';
  }
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawWorld(ctx, state, cam, VIEW_W, VIEW_H);
  if (state.mode === 'start') {
    drawStartScreen(ctx, state, VIEW_W, VIEW_H);
  } else {
    drawHud(ctx, state, VIEW_W, VIEW_H);
    if (state.mode === 'map') drawBigMap(ctx, state, VIEW_W, VIEW_H);
    if (state.mode === 'help') drawHelp(ctx, VIEW_W, VIEW_H, false);
    if (state.mode === 'pause') drawHelp(ctx, VIEW_W, VIEW_H, true);
    if (state.mode === 'settled') drawSettlement(ctx, state, VIEW_W, VIEW_H);
  }
}

// Deterministic screenshot scenes: real gameplay states, frozen for the camera.
function applyShot(name) {
  state = freshState();
  state.mode = 'play';
  state.frozen = true;
  state.t = 12.5;
  if (name === 'cover') {
    // on the farm road: traveler + buggy, town behind, windmill ahead
    state.player.x = 3205; state.player.y = 2815; state.player.dir = 1;
    state.player.angle = -0.15;
    state.buggy.x = 3340; state.buggy.y = 2872; state.buggy.angle = -0.14;
    state.stage = 1;
    state.discovered = new Set(['town']);
    state.berries = 3; state.coins = 2;
    state.timeOfDay = 0.36;
    state.zoom = 0.64;
    state.prompt = 'F — Drive the buggy';
  } else if (name === 'town') {
    state.player.x = 2335; state.player.y = 2955;
    state.buggy.x = 2560; state.buggy.y = 2945; state.buggy.angle = 0.25;
    state.stage = 0;
    state.timeOfDay = 0.5;
    state.zoom = 0.86;
    state.prompt = 'E — Talk to Mayor Mara';
  } else if (name === 'drive') {
    // on the farm road at golden hour, crystals underway
    state.driving = true;
    state.buggy.x = 3060; state.buggy.y = 2905; state.buggy.angle = -0.12; state.buggy.speed = 520;
    state.player.x = state.buggy.x; state.player.y = state.buggy.y;
    state.stage = 2;
    state.crystals = new Set(['forest']);
    state.discovered = new Set(['town', 'farm', 'forest']);
    state.berries = 6; state.coins = 4;
    state.timeOfDay = 0.68;
    state.zoom = 0.72;
  } else if (name === 'peak') {
    // dusk at the beacon, crystals gathered, about to light it
    state.player.x = 2385; state.player.y = 618;
    state.buggy.x = 2525; state.buggy.y = 640; state.buggy.angle = -1.9;
    state.stage = 3;
    state.crystals = new Set(['forest', 'lake', 'ruins']);
    state.discovered = new Set(['town', 'farm', 'lake', 'forest', 'ruins', 'cave', 'peak']);
    state.berries = 9; state.coins = 7;
    state.timeOfDay = 0.76;
    state.zoom = 0.8;
    state.prompt = 'E — Light the Ember Beacon ✦';
  } else if (name === 'map' || name === 'dialogue' || name === 'settled') {
    // QA scenes for the big map, dialogue box and settlement panel
    state.player.x = 3150; state.player.y = 2100;
    state.buggy.x = 3220; state.buggy.y = 2160; state.buggy.angle = -0.7;
    state.stage = 2;
    state.crystals = new Set(['forest', 'ruins']);
    state.discovered = new Set(['town', 'farm', 'forest', 'ruins', 'lake']);
    state.berries = 8; state.coins = 5;
    state.elapsed = 754;
    state.droveMeters = 2310;
    state.timeOfDay = 0.44;
    state.zoom = 0.72;
    if (name === 'map') state.mode = 'map';
    if (name === 'dialogue') state.dialogue = { lines: DIALOGUE.farmer, index: 1, onDone: null };
    if (name === 'settled') {
      state.mode = 'settled';
      state.stage = 4;
      state.beaconLit = true;
      state.crystals = new Set(['forest', 'lake', 'ruins']);
      state.discovered = new Set(['town', 'farm', 'lake', 'forest', 'ruins', 'cave', 'peak']);
    }
  } else if (name === 'start') {
    state.mode = 'start';
    state.player.x = 2310; state.player.y = 3075;
    state.buggy.x = 2455; state.buggy.y = 3052; state.buggy.angle = -0.5;
    state.timeOfDay = 0.36;
    state.zoom = 0.74;
  }
  const sun = Math.sin(state.timeOfDay * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5;
  state.darkness = Math.max(0, Math.min(1, 1.15 - sun * 1.5));
  state.objective = objective(state);
  // settle NPCs/animals into lively spots without randomness
  for (let i = 0; i < 90; i++) {
    updateNpcs(state.npcs, 1 / 30, state.t + i / 30);
    updateAnimals(state.animals, 1 / 30, state.t + i / 30);
  }
  updateCamera(1);
}

attachInput(canvas);
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  applyShot(shot);
  render();
} else {
  state.objective = objective(state);
  updateCamera(1);
  render();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.frozen) {
    handleUiKeys();
    if (state.mode === 'play' || state.mode === 'start') update(dt);
    else {
      state.t += dt;
      updateNpcs(state.npcs, dt, state.t);
      updateAnimals(state.animals, dt, state.t);
    }
    updateCamera(dt);
    render();
    endFrame();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
