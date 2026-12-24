// Heads-up display for Sunvale Wilds: quest banner, compass, minimap with
// a dashed route to the objective, status bars and the menu screens.
// Big type and strong contrast so a shrunk screenshot still tells the story.

import { WORLD, LANDMARKS, ROADS, LAKE, RIVER } from './world.js';
import { stageOf } from './quests.js';

function panel(ctx, x, y, w, h, fill = 'rgba(20,34,28,0.78)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#ffffff', weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawMinimap(ctx, state, x, y, w, h, big = false) {
  panel(ctx, x - 8, y - 34, w + 16, h + 44, 'rgba(20,34,28,0.82)');
  text(ctx, big ? '☀ SUNVALE WILDS — MAP' : '☀ SUNVALE MAP', x + 4, y - 10, big ? 26 : 19, '#ffd166', 900);
  const sx = (wx) => x + (wx / WORLD.w) * w;
  const sy = (wy) => y + (wy / WORLD.h) * h;
  // land
  ctx.fillStyle = '#79bd63';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.clip();
  // highlands + pinewood
  ctx.fillStyle = '#a8b8c8';
  ctx.fillRect(x, y, w, h * 0.17);
  ctx.fillStyle = 'rgba(46,106,64,0.55)';
  ctx.beginPath(); ctx.ellipse(sx(900), sy(1950), w * 0.19, h * 0.33, 0, 0, Math.PI * 2); ctx.fill();
  // lake + river
  ctx.fillStyle = '#38b6e3';
  ctx.beginPath(); ctx.ellipse(sx(LAKE.x), sy(LAKE.y), (LAKE.rx / WORLD.w) * w, (LAKE.ry / WORLD.h) * h, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#38b6e3';
  ctx.lineWidth = big ? 7 : 4;
  ctx.beginPath();
  ctx.moveTo(sx(RIVER[0][0]), sy(RIVER[0][1]));
  for (let i = 1; i < RIVER.length; i++) ctx.lineTo(sx(RIVER[i][0]), sy(RIVER[i][1]));
  ctx.stroke();
  // roads
  ctx.strokeStyle = '#f0e0b8';
  ctx.lineWidth = big ? 6 : 3.5;
  ctx.lineCap = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    ctx.moveTo(sx(road[0][0]), sy(road[0][1]));
    for (let i = 1; i < road.length; i++) ctx.lineTo(sx(road[i][0]), sy(road[i][1]));
    ctx.stroke();
  }
  // dashed route from the player to the objective
  if (state.objective) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = big ? 6 : 4;
    ctx.setLineDash([9, 8]);
    ctx.lineDashOffset = -state.t * 26;
    ctx.beginPath();
    ctx.moveTo(sx(state.player.x), sy(state.player.y));
    ctx.lineTo(sx(state.objective.x), sy(state.objective.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // landmarks
  for (const l of LANDMARKS) {
    const found = state.discovered.has(l.id);
    ctx.fillStyle = found ? l.color : 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), big ? 9 : 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,34,28,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (big) {
      const east = sx(l.x) > x + w - 250;
      text(ctx, `${l.icon} ${l.name}`, sx(l.x) + (east ? -14 : 14), sy(l.y) + 7, 21, '#ffffff', 800, east ? 'right' : 'left');
    }
  }
  // objective star
  if (state.objective) {
    const ox = sx(state.objective.x), oy = sy(state.objective.y);
    const pulse = 1 + Math.sin(state.t * 4) * 0.18;
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#8a5a00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = (i % 2 === 0 ? 13 : 6) * pulse * (big ? 1.5 : 1);
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = ox + Math.cos(a) * r, py = oy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // buggy + player arrow
  ctx.fillStyle = '#ef476f';
  ctx.beginPath(); ctx.arc(sx(state.buggy.x), sy(state.buggy.y), big ? 8 : 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  const px = sx(state.player.x), py = sy(state.player.y);
  const facing = state.driving ? state.buggy.angle : state.player.angle;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(facing);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#118ab2';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(big ? 15 : 11, 0);
  ctx.lineTo(big ? -10 : -8, big ? 8 : 6);
  ctx.lineTo(big ? -5 : -4, 0);
  ctx.lineTo(big ? -10 : -8, big ? -8 : -6);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

export function drawHud(ctx, state, w, h) {
  const stage = stageOf(state);
  // quest banner, top-left
  panel(ctx, 18, 16, 442, 104);
  text(ctx, '★ QUEST', 38, 48, 19, '#ffd166', 900);
  const crystalNote = state.stage === 2 ? `  ◆ ${state.crystals.size}/3` : '';
  text(ctx, stage.title + crystalNote, 38, 84, 31, '#ffffff', 900);
  let detail = stage.detail;
  if (state.objective) {
    const d = Math.round(Math.hypot(state.objective.x - state.player.x, state.objective.y - state.player.y) / 10);
    detail += ` · ${d} m`;
  }
  text(ctx, detail, 38, 110, 20, '#cfe8c8', 600);

  // compass, top-centre
  const facing = state.driving ? state.buggy.angle : state.player.angle;
  panel(ctx, w / 2 - 128, 16, 256, 46);
  const dirs = [['N', -Math.PI / 2], ['E', 0], ['S', Math.PI / 2], ['W', Math.PI]];
  for (const [label, ang] of dirs) {
    let rel = ang - facing;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.25) continue;
    const cx = w / 2 + rel * 92;
    const main = Math.abs(rel) < 0.22;
    text(ctx, label, cx, 49, main ? 27 : 21, main ? '#ffd166' : '#cfe8c8', 900, 'center');
  }
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(w / 2, 24); ctx.lineTo(w / 2 - 7, 13); ctx.lineTo(w / 2 + 7, 13);
  ctx.closePath(); ctx.fill();
  // objective star on the compass: turn until it sits under the centre tick
  if (state.objective) {
    const toGoal = Math.atan2(state.objective.y - state.player.y,
      state.objective.x - state.player.x);
    let rel = toGoal - facing;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const gx = w / 2 + Math.max(-1.25, Math.min(1.25, rel)) * 92;
    const pulse = 1 + Math.sin(state.t * 4) * 0.15;
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#8a5a00';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = (i % 2 === 0 ? 7.5 : 3.4) * pulse;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = gx + Math.cos(a) * r, py = 27 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  // minimap, top-right
  drawMinimap(ctx, state, w - 272, 58, 248, 186);

  // status, bottom-left
  panel(ctx, 18, h - 118, 330, 100);
  const mode = state.driving
    ? `Buggy · ${Math.abs(Math.round(state.buggy.speed * 0.18))} km/h`
    : 'On foot · exploring';
  text(ctx, mode, 38, h - 84, 24, '#ffffff', 900);
  // stamina bar
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.roundRect(38, h - 72, 200, 14, 7); ctx.fill();
  ctx.fillStyle = state.stamina > 0.25 ? '#7bc96f' : '#ef476f';
  ctx.beginPath(); ctx.roundRect(38, h - 72, 200 * state.stamina, 14, 7); ctx.fill();
  text(ctx, 'stamina', 248, h - 59, 16, '#cfe8c8', 600);
  const clock = state.darkness > 0.55 ? '☾ Night' : state.darkness > 0.25 ? '☀ Dusk' : '☀ Day';
  text(ctx, `Berries ${state.berries} · Coins ${state.coins} · Places ${state.discovered.size}/7 · ${clock}`,
    38, h - 32, 19, '#ffe9a3', 800);

  // controls hint, bottom-right
  panel(ctx, w - 356, h - 74, 338, 56, 'rgba(20,34,28,0.62)');
  text(ctx, 'WASD move · E talk · F buggy · M map', w - 187, h - 48, 18, '#e8f4e0', 700, 'center');
  text(ctx, 'Shift sprint · Space dash · H help', w - 187, h - 26, 18, '#e8f4e0', 700, 'center');

  // discovery toast
  if (state.toast && state.toast.until > state.t) {
    const label = `✦ Discovered: ${state.toast.text}`;
    ctx.font = '900 30px system-ui, sans-serif';
    const tw = ctx.measureText(label).width + 52;
    panel(ctx, w / 2 - tw / 2, 84, tw, 56, 'rgba(90,60,10,0.85)');
    text(ctx, label, w / 2, 122, 30, '#ffe9a3', 900, 'center');
  }

  // interact prompt
  if (state.prompt && !state.dialogue) {
    ctx.font = '800 24px system-ui, sans-serif';
    const tw = ctx.measureText(state.prompt).width + 44;
    panel(ctx, w / 2 - tw / 2, h - 168, tw, 50, 'rgba(20,34,28,0.88)');
    text(ctx, state.prompt, w / 2, h - 135, 24, '#ffffff', 800, 'center');
  }

  // dialogue box
  if (state.dialogue) {
    const [speaker, line] = state.dialogue.lines[state.dialogue.index];
    panel(ctx, w / 2 - 430, h - 196, 860, 140, 'rgba(24,30,44,0.92)');
    text(ctx, speaker, w / 2 - 396, h - 152, 26, '#ffd166', 900);
    wrapText(ctx, line, w / 2 - 396, h - 116, 790, 27, 34);
    text(ctx, state.dialogue.index + 1 < state.dialogue.lines.length ? 'E / click ▸' : 'E / click ✓',
      w / 2 + 396, h - 76, 19, '#9fd8ef', 800, 'right');
  }
}

function wrapText(ctx, str, x, y, maxWidth, size, lineHeight) {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  const words = str.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

export function startButton(w, h) {
  return { x: w / 2 - 170, y: h - 168, w: 340, h: 76 };
}

export function drawStartScreen(ctx, state, w, h) {
  // soft dark veil so the living valley shows behind the title
  ctx.fillStyle = 'rgba(16,30,26,0.42)';
  ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 470, 54, 940, 300, 'rgba(20,38,30,0.88)');
  text(ctx, '☀ SUNVALE WILDS', w / 2, 152, 76, '#ffd166', 900, 'center');
  text(ctx, 'An open-world valley to cross on foot or by buggy', w / 2, 202, 29, '#ffffff', 700, 'center');
  text(ctx, 'Deliver the parcel · gather 3 Sun Crystals · relight the Ember Beacon',
    w / 2, 248, 25, '#cfe8c8', 600, 'center');
  text(ctx, '7 landmarks · 1 winding river · 1 very pink buggy', w / 2, 290, 23, '#9fd8ef', 600, 'center');
  text(ctx, 'WASD move   Shift sprint   Space dash   E talk / use   F drive', w / 2, 332, 22, '#e8f4e0', 700, 'center');

  const b = startButton(w, h);
  const hover = state.mouse.x >= b.x && state.mouse.x <= b.x + b.w &&
                state.mouse.y >= b.y && state.mouse.y <= b.y + b.h;
  ctx.fillStyle = hover ? '#ffb703' : '#ffd166';
  ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 20); ctx.fill();
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '▶  START EXPLORING', w / 2, b.y + 50, 31, '#4a2f00', 900, 'center');
  text(ctx, 'or press Enter', w / 2, b.y + 108, 19, '#ffffff', 600, 'center');
}

export function drawHelp(ctx, w, h, paused) {
  ctx.fillStyle = 'rgba(12,22,20,0.66)';
  ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 400, h / 2 - 280, 800, 560, 'rgba(20,38,30,0.95)');
  text(ctx, paused ? '⏸ PAUSED' : '☀ SUNVALE WILDS — HELP', w / 2, h / 2 - 208, 42, '#ffd166', 900, 'center');
  const rows = [
    ['W A S D / arrows', 'walk · steer the buggy'],
    ['Shift', 'sprint (watch stamina)'],
    ['Space', 'dash'],
    ['E or click', 'talk · pick up · use'],
    ['F', 'get in / out of the buggy'],
    ['M', 'big map with route'],
    ['Mouse wheel', 'zoom the camera'],
    ['V', 'sound on / off'],
    ['P / Esc', 'pause'],
    ['R', 'restart the adventure'],
  ];
  rows.forEach(([key, what], i) => {
    const y = h / 2 - 150 + i * 44;
    text(ctx, key, w / 2 - 340, y, 24, '#9fd8ef', 900);
    text(ctx, what, w / 2 - 40, y, 24, '#ffffff', 600);
  });
  text(ctx, 'Roads are fastest. The dashed line on the map is your route.',
    w / 2, h / 2 + 240, 22, '#cfe8c8', 600, 'center');
}

export function drawBigMap(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(12,22,20,0.72)';
  ctx.fillRect(0, 0, w, h);
  const mw = Math.min(w - 180, (h - 190) * (WORLD.w / WORLD.h));
  const mh = mw * (WORLD.h / WORLD.w);
  drawMinimap(ctx, state, (w - mw) / 2, (h - mh) / 2 + 26, mw, mh, true);
  text(ctx, 'M / Esc to close · ★ is your objective · dashed line is the route',
    w / 2, h - 34, 22, '#ffffff', 700, 'center');
}

export function drawSettlement(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(30,24,8,0.45)';
  ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 430, h / 2 - 270, 860, 520, 'rgba(38,32,14,0.94)');
  text(ctx, '✦ THE BEACON BURNS ✦', w / 2, h / 2 - 182, 54, '#ffd166', 900, 'center');
  text(ctx, 'Sunvale glows from Pinewood to Lake Miren.', w / 2, h / 2 - 132, 27, '#ffffff', 700, 'center');
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60).toString().padStart(2, '0');
  const rows = [
    ['Adventure time', `${mins}:${secs}`],
    ['Sun Crystals', `${state.crystals.size} / 3`],
    ['Landmarks discovered', `${state.discovered.size} / 7`],
    ['Sunberries gathered', `${state.berries}`],
    ['Old coins found', `${state.coins}`],
    ['Travelled by buggy', `${Math.round(state.droveMeters)} m`],
  ];
  rows.forEach(([k, v], i) => {
    const y = h / 2 - 66 + i * 46;
    text(ctx, k, w / 2 - 320, y, 26, '#cfe8c8', 700);
    text(ctx, v, w / 2 + 320, y, 26, '#ffe9a3', 900, 'right');
  });
  text(ctx, 'Press E to keep exploring the valley', w / 2, h / 2 + 222, 25, '#9fd8ef', 800, 'center');
}
