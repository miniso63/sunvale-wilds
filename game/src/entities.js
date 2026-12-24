// Living things of the valley: townsfolk with names and errands, farm sheep,
// forest deer, lake birds — plus the trusty buggy you can drive anywhere.

import { makeRng, dist } from './world.js';

export function makeNpcs() {
  return [
    { id: 'mayor', name: 'Mayor Mara', role: 'mayor', x: 2400, y: 2790, homeX: 2400, homeY: 2790, r: 90, color: '#9d4edd', hat: '#ffd166', phase: 0 },
    { id: 'baker', name: 'Baker Pip', role: 'villager', x: 2260, y: 2830, homeX: 2260, homeY: 2830, r: 130, color: '#e76f51', hat: '#ffffff', phase: 1.4 },
    { id: 'smith', name: 'Smith Ona', role: 'villager', x: 2580, y: 2960, homeX: 2580, homeY: 2960, r: 110, color: '#457b9d', hat: '#343a40', phase: 2.6 },
    { id: 'kid', name: 'Little Fern', role: 'villager', x: 2330, y: 2980, homeX: 2330, homeY: 2980, r: 170, color: '#2a9d8f', hat: '#ef476f', phase: 4.1 },
    { id: 'farmer', name: 'Farmer Bram', role: 'farmer', x: 3620, y: 2800, homeX: 3620, homeY: 2800, r: 120, color: '#bc6c25', hat: '#e9c46a', phase: 0.7 },
    { id: 'fisher', name: 'Fisher Wren', role: 'villager', x: 3540, y: 1540, homeX: 3540, homeY: 1540, r: 80, color: '#0077b6', hat: '#90e0ef', phase: 3.3 },
    { id: 'logger', name: 'Logger Ash', role: 'villager', x: 880, y: 2040, homeX: 880, homeY: 2040, r: 130, color: '#386641', hat: '#bc4749', phase: 5.2 },
    { id: 'sage', name: 'Sage Ivo', role: 'villager', x: 2900, y: 1160, homeX: 2900, homeY: 1160, r: 90, color: '#6a4c93', hat: '#cdb4db', phase: 1.9 },
  ].map((n) => ({ ...n, tx: n.x, ty: n.y, wait: 0, dir: 1, walkPhase: 0 }));
}

export function updateNpcs(npcs, dt, t) {
  for (const n of npcs) {
    n.wait -= dt;
    if (n.wait <= 0 && dist(n.x, n.y, n.tx, n.ty) < 8) {
      const a = Math.sin(t * 0.37 + n.phase * 7.1) * Math.PI * 2;
      const rr = n.r * (0.35 + 0.6 * Math.abs(Math.sin(t * 0.21 + n.phase)));
      n.tx = n.homeX + Math.cos(a) * rr;
      n.ty = n.homeY + Math.sin(a) * rr * 0.7;
      n.wait = 1.5 + (n.phase % 2);
    }
    const dx = n.tx - n.x, dy = n.ty - n.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) {
      const speed = n.id === 'kid' ? 95 : 55;
      n.x += (dx / d) * speed * dt;
      n.y += (dy / d) * speed * dt;
      n.dir = dx >= 0 ? 1 : -1;
      n.walkPhase += dt * 7;
    }
  }
}

export function makeAnimals() {
  const rng = makeRng(777);
  const animals = [];
  for (let i = 0; i < 9; i++) {
    animals.push({ kind: 'sheep', x: 3450 + rng() * 550, y: 3050 + rng() * 260, phase: rng() * 9, dir: 1, graze: rng() * 4 });
  }
  for (let i = 0; i < 6; i++) {
    animals.push({ kind: 'deer', x: 500 + rng() * 1100, y: 1300 + rng() * 1300, phase: rng() * 9, dir: 1, graze: rng() * 4 });
  }
  for (let i = 0; i < 7; i++) {
    animals.push({ kind: 'bird', x: 3600 + rng() * 900, y: 1100 + rng() * 800, phase: rng() * 9, dir: 1, graze: 0 });
  }
  for (let i = 0; i < 5; i++) {
    animals.push({ kind: 'duck', x: 3850 + rng() * 450, y: 1300 + rng() * 380, phase: rng() * 9, dir: 1, graze: 0 });
  }
  return animals;
}

export function updateAnimals(animals, dt, t) {
  for (const a of animals) {
    if (a.kind === 'bird') {
      a.x += Math.cos(t * 0.24 + a.phase) * 55 * dt;
      a.y += Math.sin(t * 0.31 + a.phase * 2) * 40 * dt;
      a.dir = Math.cos(t * 0.24 + a.phase) >= 0 ? 1 : -1;
    } else if (a.kind === 'duck') {
      a.x += Math.cos(t * 0.18 + a.phase) * 26 * dt;
      a.y += Math.sin(t * 0.22 + a.phase) * 18 * dt;
      a.dir = Math.cos(t * 0.18 + a.phase) >= 0 ? 1 : -1;
    } else {
      a.graze -= dt;
      if (a.graze < -2.2) a.graze = 2 + (a.phase % 3);
      if (a.graze < 0) {
        const ang = a.phase * 2.4 + Math.sin(t * 0.12 + a.phase) * 1.4;
        a.x += Math.cos(ang) * 34 * dt;
        a.y += Math.sin(ang) * 24 * dt;
        a.dir = Math.cos(ang) >= 0 ? 1 : -1;
      }
    }
  }
}

// Collectibles: sunberries and old coins sprinkled along paths and clearings.
export function makePickups() {
  const rng = makeRng(4242);
  const pickups = [];
  const spots = [
    [2400, 2550], [2900, 2900], [3300, 2800], [1900, 2650], [1400, 2350],
    [1050, 1500], [2100, 900], [3450, 1350], [3820, 2200], [2380, 1600],
    [2350, 1100], [2720, 760], [700, 2400], [4200, 2600], [1200, 3200],
  ];
  for (const [x, y] of spots) {
    pickups.push({ kind: rng() < 0.55 ? 'berry' : 'coin', x: x + (rng() - 0.5) * 160, y: y + (rng() - 0.5) * 160, taken: false, phase: rng() * 9 });
  }
  for (let i = 0; i < 22; i++) {
    pickups.push({
      kind: rng() < 0.5 ? 'berry' : 'coin',
      x: 250 + rng() * 4300, y: 750 + rng() * 2700,
      taken: false, phase: rng() * 9,
    });
  }
  return pickups;
}

export function makeBuggy() {
  return { x: 2545, y: 2920, angle: -Math.PI / 2, speed: 0, steer: 0, color: '#ef476f' };
}

// Buggy physics: throttle, brake/reverse, speed-sensitive steering,
// extra grip and top speed on roads, dust handled by the renderer.
export function updateBuggy(buggy, dt, controls, onRoad) {
  const maxSpeed = onRoad ? 640 : 430;
  const accel = onRoad ? 520 : 380;
  if (controls.throttle) buggy.speed += accel * dt;
  if (controls.brake) buggy.speed -= (buggy.speed > 20 ? 760 : 300) * dt;
  buggy.speed -= buggy.speed * (onRoad ? 0.55 : 1.05) * dt; // drag
  buggy.speed = Math.max(-190, Math.min(maxSpeed, buggy.speed));
  if (Math.abs(buggy.speed) < 4 && !controls.throttle && !controls.brake) buggy.speed = 0;
  const steerTarget = controls.steer;
  buggy.steer += (steerTarget - buggy.steer) * Math.min(1, dt * 9);
  const grip = Math.min(1, Math.abs(buggy.speed) / 220);
  buggy.angle += buggy.steer * 2.05 * grip * dt * (buggy.speed < 0 ? -1 : 1);
  buggy.x += Math.cos(buggy.angle) * buggy.speed * dt;
  buggy.y += Math.sin(buggy.angle) * buggy.speed * dt;
}
