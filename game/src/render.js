// Canvas renderer for Sunvale Wilds: layered terrain, oblique buildings,
// depth-sorted trees and folk, day/night light and landmark labels that
// stay readable when a screenshot is shrunk to a thumbnail.

import {
  WORLD, LANDMARKS, ROADS, LAKE, RIVER, BRIDGE, BUILDINGS, WINDMILL,
  BEACON, CAVE, PLAZA, CRYSTALS, SCENERY, PEAKS, FIELDS, makeRng,
} from './world.js';

const patches = (() => {
  const rng = makeRng(1357);
  const list = [];
  for (let i = 0; i < 260; i++) {
    list.push({
      x: rng() * WORLD.w, y: 560 + rng() * (WORLD.h - 560),
      rx: 120 + rng() * 340, ry: 60 + rng() * 150,
      c: ['#8fce6e', '#7cc464', '#9bd67c', '#86c96a'][Math.floor(rng() * 4)],
    });
  }
  return list;
})();

function inView(x, y, view, pad = 220) {
  return x > view.x - pad && x < view.x + view.w + pad &&
         y > view.y - pad && y < view.y + view.h + pad;
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTerrain(ctx, view, t) {
  // meadow base with soft colour patches
  ctx.fillStyle = '#84c96b';
  ctx.fillRect(view.x - 50, view.y - 50, view.w + 100, view.h + 100);
  for (const p of patches) {
    if (!inView(p.x, p.y, view, 420)) continue;
    ellipse(ctx, p.x, p.y, p.rx, p.ry, p.c);
  }
  // northern highland apron under the peaks
  const grad = ctx.createLinearGradient(0, 0, 0, 900);
  grad.addColorStop(0, '#a8b8c8');
  grad.addColorStop(0.55, '#93b184');
  grad.addColorStop(1, 'rgba(132,201,107,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD.w, 900);
  // pinewood floor tint
  ellipse(ctx, 900, 1950, 950, 1250, 'rgba(46,106,64,0.30)');
  ellipse(ctx, 900, 1950, 700, 950, 'rgba(38,92,54,0.22)');

  // farm fields with crop rows
  for (const f of FIELDS) {
    if (!inView(f.x + f.w / 2, f.y + f.h / 2, view, 500)) continue;
    ctx.fillStyle = f.color;
    roundRect(ctx, f.x, f.y, f.w, f.h, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,30,0.35)';
    ctx.lineWidth = 5;
    for (let x = f.x + 34; x < f.x + f.w - 10; x += 44) {
      ctx.beginPath(); ctx.moveTo(x, f.y + 16); ctx.lineTo(x, f.y + f.h - 16); ctx.stroke();
    }
  }

  // lake with sandy shore and animated sparkles
  ellipse(ctx, LAKE.x, LAKE.y, LAKE.rx + 46, LAKE.ry + 40, '#f2e2b6');
  const lakeGrad = ctx.createRadialGradient(LAKE.x - 140, LAKE.y - 110, 80, LAKE.x, LAKE.y, LAKE.rx);
  lakeGrad.addColorStop(0, '#7fd8f7');
  lakeGrad.addColorStop(0.6, '#38b6e3');
  lakeGrad.addColorStop(1, '#1d8fc4');
  ctx.fillStyle = lakeGrad;
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 12; i++) {
    const a = i * 2.39 + Math.sin(t * 0.7 + i) * 0.05;
    const rr = 0.25 + (i % 5) * 0.15;
    const x = LAKE.x + Math.cos(a) * LAKE.rx * rr;
    const y = LAKE.y + Math.sin(a) * LAKE.ry * rr;
    ctx.beginPath();
    ctx.arc(x, y, 26 + (i % 3) * 12, 0.15 * Math.PI, 0.75 * Math.PI);
    ctx.stroke();
  }

  // river ribbon
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [width, color] of [[86, '#f2e2b6'], [64, '#3db3e0'], [30, '#7fd8f7']]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(RIVER[0][0], RIVER[0][1]);
    for (let i = 1; i < RIVER.length; i++) ctx.lineTo(RIVER[i][0], RIVER[i][1]);
    ctx.stroke();
  }

  // river flow sparkles so the water reads as moving, not a canal
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 5;
  ctx.setLineDash([34, 52]);
  ctx.lineDashOffset = -t * 60;
  ctx.beginPath();
  ctx.moveTo(RIVER[0][0], RIVER[0][1]);
  for (let i = 1; i < RIVER.length; i++) ctx.lineTo(RIVER[i][0], RIVER[i][1]);
  ctx.stroke();
  ctx.setLineDash([]);

  // roads: pale dirt with a darker worn centre line
  for (const road of ROADS) {
    for (const [width, color] of [[74, '#e8d8ae'], [58, '#dfc896']]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(road[0][0], road[0][1]);
      for (let i = 1; i < road.length; i++) ctx.lineTo(road[i][0], road[i][1]);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(160,128,74,0.5)';
    ctx.lineWidth = 5;
    ctx.setLineDash([26, 30]);
    ctx.beginPath();
    ctx.moveTo(road[0][0], road[0][1]);
    for (let i = 1; i < road.length; i++) ctx.lineTo(road[i][0], road[i][1]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // town plaza + fountain
  ellipse(ctx, PLAZA.x, PLAZA.y, 300, 235, '#e8d8ae');
  ellipse(ctx, PLAZA.x, PLAZA.y, 262, 200, '#f0e0b8');
  ellipse(ctx, PLAZA.x, PLAZA.y, 74, 58, '#b8c4ce');
  ellipse(ctx, PLAZA.x, PLAZA.y, 60, 46, '#5ec8e8');
  ellipse(ctx, PLAZA.x, PLAZA.y - 6, 16, 12, '#eaf6fb');

  // bridge over the river south of town
  ctx.save();
  ctx.translate(BRIDGE.x, BRIDGE.y);
  ctx.rotate(BRIDGE.angle);
  ctx.fillStyle = '#a9744f';
  roundRect(ctx, -95, -42, 190, 84, 14);
  ctx.fill();
  ctx.fillStyle = '#c08a5e';
  for (let x = -84; x < 90; x += 24) ctx.fillRect(x, -38, 15, 76);
  ctx.fillStyle = '#7c4a2d';
  ctx.fillRect(-95, -48, 190, 10);
  ctx.fillRect(-95, 38, 190, 10);
  ctx.restore();

  // lake dock
  ctx.fillStyle = '#a9744f';
  roundRect(ctx, 3470, 1560, 230, 46, 10);
  ctx.fill();
  ctx.fillStyle = '#c08a5e';
  for (let x = 3482; x < 3690; x += 28) ctx.fillRect(x, 1566, 18, 34);
}

function drawPeaks(ctx, view) {
  for (const p of PEAKS) {
    if (!inView(p.x, p.y, view, 800)) continue;
    const baseY = p.y + p.h / 2;
    // shadowed east face, lit west face, snow cap
    ctx.fillStyle = '#7d8ea3';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - p.h / 2);
    ctx.lineTo(p.x + p.w / 2, baseY);
    ctx.lineTo(p.x, baseY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9db2c8';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - p.h / 2);
    ctx.lineTo(p.x, baseY);
    ctx.lineTo(p.x - p.w / 2, baseY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - p.h / 2);
    ctx.lineTo(p.x + p.w * 0.13, p.y - p.h / 2 + p.h * 0.24);
    ctx.lineTo(p.x + p.w * 0.04, p.y - p.h / 2 + p.h * 0.19);
    ctx.lineTo(p.x - p.w * 0.05, p.y - p.h / 2 + p.h * 0.26);
    ctx.lineTo(p.x - p.w * 0.13, p.y - p.h / 2 + p.h * 0.24);
    ctx.closePath(); ctx.fill();
  }
}

function drawRuinsAndCave(ctx, view) {
  // Old Ruins: broken ring of pillars around a mossy altar
  if (inView(1520, 920, view, 420)) {
    ellipse(ctx, 1520, 940, 240, 170, 'rgba(180,170,150,0.55)');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const x = 1520 + Math.cos(a) * 175;
      const y = 930 + Math.sin(a) * 125;
      const h = 60 + ((i * 37) % 70);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ellipse(ctx, x + 8, y + 8, 30, 12, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = '#cfc7b8';
      roundRect(ctx, x - 17, y - h, 34, h, 6); ctx.fill();
      ctx.fillStyle = '#e6dfd2';
      roundRect(ctx, x - 23, y - h - 12, 46, 16, 5); ctx.fill();
      ctx.fillStyle = 'rgba(90,140,80,0.7)';
      ellipse(ctx, x - 8, y - h + 16, 12, 8, 'rgba(90,140,80,0.7)');
    }
    ctx.fillStyle = '#bdb29c';
    roundRect(ctx, 1468, 884, 104, 52, 10); ctx.fill();
  }
  // Crystal Cave: rocky mound with a glowing mouth
  if (inView(CAVE.x, CAVE.y, view, 460)) {
    ellipse(ctx, CAVE.x, CAVE.y + 66, 230, 62, 'rgba(0,0,0,0.20)');
    ctx.fillStyle = '#8d99ae';
    ctx.beginPath();
    ctx.moveTo(CAVE.x - 230, CAVE.y + 80);
    ctx.quadraticCurveTo(CAVE.x - 120, CAVE.y - 190, CAVE.x, CAVE.y - 210);
    ctx.quadraticCurveTo(CAVE.x + 150, CAVE.y - 180, CAVE.x + 230, CAVE.y + 80);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a7b4c6';
    ctx.beginPath();
    ctx.moveTo(CAVE.x - 230, CAVE.y + 80);
    ctx.quadraticCurveTo(CAVE.x - 120, CAVE.y - 190, CAVE.x, CAVE.y - 210);
    ctx.quadraticCurveTo(CAVE.x - 40, CAVE.y - 40, CAVE.x - 30, CAVE.y + 80);
    ctx.closePath(); ctx.fill();
    const glow = ctx.createRadialGradient(CAVE.x, CAVE.y + 30, 8, CAVE.x, CAVE.y + 30, 130);
    glow.addColorStop(0, 'rgba(144,224,239,0.95)');
    glow.addColorStop(0.5, 'rgba(72,202,228,0.55)');
    glow.addColorStop(1, 'rgba(72,202,228,0)');
    ctx.fillStyle = glow;
    ellipse(ctx, CAVE.x, CAVE.y + 30, 130, 105, glow);
    ctx.fillStyle = '#12303f';
    ctx.beginPath();
    ctx.ellipse(CAVE.x, CAVE.y + 42, 58, 74, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(CAVE.x - 58, CAVE.y + 40, 116, 44);
    // crystal shards at the mouth
    for (const [dx, s] of [[-92, 1], [88, 0.8], [-64, 0.6], [118, 0.55]]) {
      ctx.fillStyle = '#90e0ef';
      ctx.beginPath();
      ctx.moveTo(CAVE.x + dx, CAVE.y + 84);
      ctx.lineTo(CAVE.x + dx + 13 * s, CAVE.y + 84 - 52 * s);
      ctx.lineTo(CAVE.x + dx + 27 * s, CAVE.y + 84);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawBuilding(ctx, b) {
  const x = b.x - b.w / 2, y = b.y - b.h / 2;
  ellipse(ctx, b.x + 12, b.y + b.h / 2 + 8, b.w * 0.58, 20, 'rgba(0,0,0,0.20)');
  // walls (front face) + side shade
  ctx.fillStyle = b.wall;
  roundRect(ctx, x, y + 18, b.w, b.h - 6, 8); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  ctx.fillRect(x + b.w - 26, y + 18, 26, b.h - 6);
  // roof: two slabs meeting at a ridge
  ctx.fillStyle = b.roof;
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 30);
  ctx.lineTo(b.x, y - b.h * 0.34);
  ctx.lineTo(x + b.w + 14, y + 30);
  ctx.lineTo(x + b.w - 6, y + 46);
  ctx.lineTo(x + 6, y + 46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 30);
  ctx.lineTo(b.x, y - b.h * 0.34);
  ctx.lineTo(b.x, y + 46);
  ctx.lineTo(x + 6, y + 46);
  ctx.closePath(); ctx.fill();
  // door + glowing windows
  ctx.fillStyle = '#7c4a2d';
  roundRect(ctx, b.x - 15, b.y + b.h / 2 - 46, 30, 46, 8); ctx.fill();
  ctx.fillStyle = '#ffe9a3';
  roundRect(ctx, x + 18, b.y - 8, 26, 26, 5); ctx.fill();
  roundRect(ctx, x + b.w - 44, b.y - 8, 26, 26, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(124,74,45,0.8)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 18, b.y - 8, 26, 26);
  ctx.strokeRect(x + b.w - 44, b.y - 8, 26, 26);
  if (b.label) {
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(b.label).width + 22;
    ctx.fillStyle = 'rgba(43,32,20,0.78)';
    roundRect(ctx, b.x - w / 2, y - b.h * 0.34 - 40, w, 30, 15); ctx.fill();
    ctx.fillStyle = '#fff7e0';
    ctx.fillText(b.label, b.x, y - b.h * 0.34 - 18);
  }
}

function drawWindmill(ctx, t) {
  const { x, y } = WINDMILL;
  ellipse(ctx, x + 14, y + 92, 86, 22, 'rgba(0,0,0,0.20)');
  ctx.fillStyle = '#f4ead5';
  ctx.beginPath();
  ctx.moveTo(x - 52, y + 92);
  ctx.lineTo(x - 30, y - 120);
  ctx.lineTo(x + 30, y - 120);
  ctx.lineTo(x + 52, y + 92);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#bc4749';
  ctx.beginPath();
  ctx.moveTo(x - 44, y - 112);
  ctx.lineTo(x, y - 178);
  ctx.lineTo(x + 44, y - 112);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7c4a2d';
  roundRect(ctx, x - 14, y + 44, 28, 48, 8); ctx.fill();
  ctx.fillStyle = '#ffe9a3';
  roundRect(ctx, x - 13, y - 66, 26, 26, 5); ctx.fill();
  // turning sails
  ctx.save();
  ctx.translate(x, y - 128);
  ctx.rotate(t * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#fff8e7';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(118, -17);
    ctx.lineTo(118, 17);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#a9744f';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(124, 0); ctx.stroke();
  }
  ctx.restore();
  ellipse(ctx, x, y - 128, 15, 15, '#7c4a2d');
}

function drawBeacon(ctx, t, lit) {
  const { x, y } = BEACON;
  ellipse(ctx, x + 10, y + 58, 90, 24, 'rgba(0,0,0,0.22)');
  // stone tower
  ctx.fillStyle = '#9aa7b8';
  ctx.beginPath();
  ctx.moveTo(x - 44, y + 60);
  ctx.lineTo(x - 27, y - 96);
  ctx.lineTo(x + 27, y - 96);
  ctx.lineTo(x + 44, y + 60);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b6c2d2';
  ctx.beginPath();
  ctx.moveTo(x - 44, y + 60);
  ctx.lineTo(x - 27, y - 96);
  ctx.lineTo(x, y - 96);
  ctx.lineTo(x, y + 60);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,85,105,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const yy = y + 26 - i * 36;
    ctx.beginPath(); ctx.moveTo(x - 38 + i * 4, yy); ctx.lineTo(x + 38 - i * 4, yy); ctx.stroke();
  }
  // iron crown + crystal heart
  ctx.fillStyle = '#343a40';
  roundRect(ctx, x - 40, y - 118, 80, 24, 8); ctx.fill();
  const pulse = lit ? 1 + Math.sin(t * 3) * 0.12 : 0.55;
  if (lit) {
    const glow = ctx.createRadialGradient(x, y - 148, 6, x, y - 148, 210);
    glow.addColorStop(0, 'rgba(255,209,102,0.9)');
    glow.addColorStop(0.45, 'rgba(255,159,67,0.38)');
    glow.addColorStop(1, 'rgba(255,159,67,0)');
    ellipse(ctx, x, y - 148, 210, 190, glow);
    // rotating light beams
    ctx.save();
    ctx.translate(x, y - 148);
    ctx.rotate(Math.sin(t * 0.4) * 0.5);
    ctx.fillStyle = 'rgba(255,224,138,0.20)';
    for (const s of [1, -1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(s * 620, -70);
      ctx.lineTo(s * 620, 70);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  ctx.fillStyle = lit ? '#ffd166' : '#e8b34b';
  ctx.beginPath();
  ctx.moveTo(x, y - 148 - 42 * pulse);
  ctx.lineTo(x + 26 * pulse, y - 148);
  ctx.lineTo(x, y - 148 + 42 * pulse);
  ctx.lineTo(x - 26 * pulse, y - 148);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.moveTo(x, y - 148 - 42 * pulse);
  ctx.lineTo(x + 12 * pulse, y - 148);
  ctx.lineTo(x, y - 148 + 20 * pulse);
  ctx.lineTo(x - 12 * pulse, y - 148);
  ctx.closePath(); ctx.fill();
}

function drawPine(ctx, p) {
  const s = p.s;
  ellipse(ctx, p.x + 8 * s, p.y + 6 * s, 30 * s, 10 * s, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = '#6f4a2f';
  ctx.fillRect(p.x - 5 * s, p.y - 16 * s, 10 * s, 20 * s);
  const greens = ['#2d6a4f', '#35795a', '#40916c'];
  for (let i = 0; i < 3; i++) {
    const w = (56 - i * 13) * s;
    const topY = p.y - (44 + i * 34) * s;
    ctx.fillStyle = greens[(i + Math.floor(p.tone * 3)) % 3];
    ctx.beginPath();
    ctx.moveTo(p.x, topY - 40 * s);
    ctx.lineTo(p.x + w / 2, topY + 16 * s);
    ctx.lineTo(p.x - w / 2, topY + 16 * s);
    ctx.closePath(); ctx.fill();
  }
}

function drawTree(ctx, tr) {
  const s = tr.s;
  ellipse(ctx, tr.x + 10 * s, tr.y + 8 * s, 36 * s, 12 * s, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = '#7c4a2d';
  ctx.fillRect(tr.x - 6 * s, tr.y - 30 * s, 12 * s, 34 * s);
  const greens = ['#57a64b', '#66bb55', '#4c9950'];
  const base = greens[Math.floor(tr.tone * 3) % 3];
  ellipse(ctx, tr.x, tr.y - 62 * s, 44 * s, 40 * s, base);
  ellipse(ctx, tr.x - 30 * s, tr.y - 42 * s, 30 * s, 26 * s, base);
  ellipse(ctx, tr.x + 30 * s, tr.y - 44 * s, 31 * s, 27 * s, base);
  ellipse(ctx, tr.x - 12 * s, tr.y - 78 * s, 24 * s, 18 * s, 'rgba(255,255,255,0.20)');
  if (tr.fruit) {
    ctx.fillStyle = '#ef476f';
    for (const [dx, dy] of [[-24, -56], [14, -72], [28, -40], [-6, -38]]) {
      ellipse(ctx, tr.x + dx * s, tr.y + dy * s, 6 * s, 6 * s, '#ef476f');
    }
  }
}

function drawRock(ctx, r) {
  const s = r.s;
  ellipse(ctx, r.x + 6 * s, r.y + 8 * s, 30 * s, 10 * s, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = r.tone < 0.5 ? '#9aa7b8' : '#8d99ae';
  ctx.beginPath();
  ctx.moveTo(r.x - 30 * s, r.y + 8 * s);
  ctx.lineTo(r.x - 14 * s, r.y - 24 * s);
  ctx.lineTo(r.x + 12 * s, r.y - 30 * s);
  ctx.lineTo(r.x + 30 * s, r.y + 8 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.moveTo(r.x - 14 * s, r.y - 24 * s);
  ctx.lineTo(r.x + 12 * s, r.y - 30 * s);
  ctx.lineTo(r.x + 4 * s, r.y - 4 * s);
  ctx.lineTo(r.x - 16 * s, r.y - 2 * s);
  ctx.closePath(); ctx.fill();
}

export function drawPerson(ctx, x, y, opts) {
  const { color, hat, dir = 1, walkPhase = 0, moving = false, scale = 1, backpack = false } = opts;
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 4 : Math.sin(walkPhase * 0.4) * 1.2;
  ellipse(ctx, x, y + 4, 20 * scale, 7 * scale, 'rgba(0,0,0,0.25)');
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(dir * scale, scale);
  // legs
  const swing = moving ? Math.sin(walkPhase) * 9 : 0;
  ctx.strokeStyle = '#3d405b';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(swing, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(-swing, 0); ctx.stroke();
  // backpack behind the coat
  if (backpack) {
    ctx.fillStyle = '#f4a261';
    roundRect(ctx, -24, -52, 17, 30, 7); ctx.fill();
    ctx.fillStyle = '#e76f51';
    roundRect(ctx, -24, -52, 17, 11, 6); ctx.fill();
  }
  // coat body
  ctx.fillStyle = color;
  roundRect(ctx, -15, -56, 30, 40, 12); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, -15, -56, 12, 40, 10); ctx.fill();
  // arm swinging
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(6, -48); ctx.lineTo(13, -28 + (moving ? -swing * 0.7 : 0)); ctx.stroke();
  // head + hat
  ellipse(ctx, 2, -68, 14, 15, '#ffd9b3');
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.ellipse(2, -78, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, -9, -96, 22, 19, 7); ctx.fill();
  // eye + smile
  ctx.fillStyle = '#263238';
  ellipse(ctx, 9, -68, 2.4, 3.2, '#263238');
  ctx.strokeStyle = '#263238';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(7, -62, 5, 0.15 * Math.PI, 0.7 * Math.PI); ctx.stroke();
  ctx.restore();
}

function drawBuggy(ctx, buggy, driving, t) {
  ctx.save();
  ctx.translate(buggy.x, buggy.y);
  ctx.rotate(buggy.angle);
  ellipse(ctx, 4, 10, 58, 30, 'rgba(0,0,0,0.28)');
  // wheels
  const spin = t * buggy.speed * 0.05;
  for (const [wx, wy] of [[34, -30], [34, 30], [-34, -30], [-34, 30]]) {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.fillStyle = '#263238';
    roundRect(ctx, -15, -9, 30, 18, 8); ctx.fill();
    ctx.strokeStyle = '#90a4ae';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(spin) * 9, Math.sin(spin) * 5);
    ctx.lineTo(-Math.cos(spin) * 9, -Math.sin(spin) * 5);
    ctx.stroke();
    ctx.restore();
  }
  // body
  ctx.fillStyle = buggy.color;
  roundRect(ctx, -52, -30, 104, 60, 20); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  roundRect(ctx, -52, -30, 104, 22, 18); ctx.fill();
  // hood + windshield + seats
  ctx.fillStyle = '#d90452';
  roundRect(ctx, 22, -24, 28, 48, 12); ctx.fill();
  ctx.fillStyle = '#caf0f8';
  roundRect(ctx, 8, -24, 13, 48, 6); ctx.fill();
  ctx.fillStyle = '#5a3d2b';
  roundRect(ctx, -38, -24, 34, 20, 8); ctx.fill();
  roundRect(ctx, -38, 4, 34, 20, 8); ctx.fill();
  // headlights
  ellipse(ctx, 52, -18, 7, 9, '#fff3b0');
  ellipse(ctx, 52, 18, 7, 9, '#fff3b0');
  // spare crystal rack on the back
  ctx.strokeStyle = '#7c4a2d';
  ctx.lineWidth = 5;
  ctx.strokeRect(-58, -20, 10, 40);
  ctx.restore();
  if (driving) {
    // driver head + hat peeking over the seat
    ellipse(ctx, buggy.x - Math.cos(buggy.angle) * 16, buggy.y - Math.sin(buggy.angle) * 16 - 20, 13, 14, '#ffd9b3');
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(buggy.x - Math.cos(buggy.angle) * 16, buggy.y - Math.sin(buggy.angle) * 16 - 30, 19, 6.5, buggy.angle, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAnimal(ctx, a, t) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.scale(a.dir, 1);
  if (a.kind === 'sheep') {
    ellipse(ctx, 2, 6, 26, 8, 'rgba(0,0,0,0.18)');
    ctx.strokeStyle = '#5a4a3a';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-13, -8); ctx.lineTo(-13, 5); ctx.moveTo(13, -8); ctx.lineTo(13, 5); ctx.stroke();
    ellipse(ctx, 0, -20, 29, 21, '#ffffff');
    ellipse(ctx, -14, -30, 17, 13, '#ffffff');
    ellipse(ctx, 14, -31, 16, 12, '#f4f1de');
    const headY = a.graze > 0 ? -6 : -22;
    ellipse(ctx, 30, headY, 11, 9, '#5a4a3a');
    ellipse(ctx, 33, headY - 3, 2.4, 2.4, '#ffffff');
  } else if (a.kind === 'deer') {
    ellipse(ctx, 2, 8, 28, 8, 'rgba(0,0,0,0.18)');
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-16, -16); ctx.lineTo(-16, 6);
    ctx.moveTo(16, -16); ctx.lineTo(16, 6);
    ctx.stroke();
    ellipse(ctx, 0, -28, 31, 18, '#c08552');
    ellipse(ctx, -8, -32, 6, 4, '#f4e1c1');
    ellipse(ctx, 10, -24, 5, 3.6, '#f4e1c1');
    const headY = a.graze > 0 ? -14 : -48;
    ctx.strokeStyle = '#c08552';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(24, -36); ctx.lineTo(36, headY); ctx.stroke();
    ellipse(ctx, 40, headY - 2, 11, 8, '#d9a066');
    ctx.strokeStyle = '#7c4a2d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(36, headY - 9); ctx.lineTo(30, headY - 24);
    ctx.moveTo(33, headY - 17); ctx.lineTo(24, headY - 20);
    ctx.moveTo(42, headY - 9); ctx.lineTo(42, headY - 25);
    ctx.stroke();
  } else if (a.kind === 'duck') {
    ellipse(ctx, 0, 4, 17, 6, 'rgba(0,0,0,0.15)');
    ellipse(ctx, 0, -5, 18, 11, '#ffffff');
    ellipse(ctx, 15, -14, 8, 8, '#ffffff');
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.moveTo(21, -14); ctx.lineTo(31, -11); ctx.lineTo(21, -8);
    ctx.closePath(); ctx.fill();
  } else { // bird, with a soft shadow far below
    ellipse(ctx, 0, 66, 16, 5, 'rgba(0,0,0,0.14)');
    const flap = Math.sin(t * 9 + a.phase * 5) * 12;
    ctx.strokeStyle = '#3d5a80';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-20, -flap);
    ctx.quadraticCurveTo(-7, 3, 0, 0);
    ctx.quadraticCurveTo(7, 3, 20, -flap);
    ctx.stroke();
    ellipse(ctx, 0, 0, 8, 6, '#98c1d9');
  }
  ctx.restore();
}

function drawPickup(ctx, p, t) {
  const bob = Math.sin(t * 2.6 + p.phase) * 5;
  ellipse(ctx, p.x, p.y + 8, 15, 5, 'rgba(0,0,0,0.20)');
  if (p.kind === 'berry') {
    ctx.strokeStyle = '#2d6a4f';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 18 + bob); ctx.quadraticCurveTo(p.x + 8, p.y - 30 + bob, p.x + 15, p.y - 28 + bob); ctx.stroke();
    ellipse(ctx, p.x - 8, p.y - 8 + bob, 11, 11, '#ef476f');
    ellipse(ctx, p.x + 8, p.y - 10 + bob, 11, 11, '#e63950');
    ellipse(ctx, p.x, p.y + 1 + bob, 11, 11, '#ff5d8f');
    ellipse(ctx, p.x - 11, p.y - 12 + bob, 3.4, 3.4, 'rgba(255,255,255,0.8)');
  } else {
    ellipse(ctx, p.x, p.y - 12 + bob, 13, 13, '#ffd166');
    ellipse(ctx, p.x, p.y - 12 + bob, 9, 9, '#ffe29a');
    ctx.fillStyle = '#b8860b';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('S', p.x, p.y - 6 + bob);
  }
}

function drawCrystal(ctx, c, t) {
  const bob = Math.sin(t * 2 + c.x) * 7;
  const glow = ctx.createRadialGradient(c.x, c.y - 46 + bob, 4, c.x, c.y - 46 + bob, 95);
  glow.addColorStop(0, 'rgba(255,209,102,0.85)');
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ellipse(ctx, c.x, c.y - 46 + bob, 95, 95, glow);
  ellipse(ctx, c.x, c.y + 10, 30, 9, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = '#ffb703';
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - 96 + bob);
  ctx.lineTo(c.x + 27, c.y - 46 + bob);
  ctx.lineTo(c.x, c.y + 2 + bob);
  ctx.lineTo(c.x - 27, c.y - 46 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe29a';
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - 96 + bob);
  ctx.lineTo(c.x + 13, c.y - 46 + bob);
  ctx.lineTo(c.x, c.y - 22 + bob);
  ctx.lineTo(c.x - 13, c.y - 46 + bob);
  ctx.closePath(); ctx.fill();
}

function drawLandmarkLabels(ctx, view, discovered) {
  ctx.textAlign = 'center';
  for (const l of LANDMARKS) {
    // only label landmarks comfortably inside the frame, never clipped
    if (l.x < view.x + 150 || l.x > view.x + view.w - 150) continue;
    if (l.y < view.y + 190 || l.y > view.y + view.h - 60) continue;
    const labelY = l.id === 'peak' ? l.y - 215 : l.y - 150;
    const text = `${l.icon} ${l.name}${discovered.has(l.id) ? ' ✓' : ''}`;
    ctx.font = '800 27px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 34;
    ctx.fillStyle = 'rgba(24,36,28,0.72)';
    roundRect(ctx, l.x - w / 2, labelY - 24, w, 42, 21);
    ctx.fill();
    ctx.strokeStyle = l.color;
    ctx.lineWidth = 3;
    roundRect(ctx, l.x - w / 2, labelY - 24, w, 42, 21);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, l.x, labelY + 7);
    // little stem down to the place itself
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(l.x, labelY + 20);
    ctx.lineTo(l.x, labelY + 62);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawObjectiveMarker(ctx, target, t) {
  if (!target) return;
  const bob = Math.sin(t * 3.4) * 9;
  ctx.strokeStyle = 'rgba(255,209,102,0.95)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(target.x, target.y + 14, 52 + Math.sin(t * 3.4) * 7, 18, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(target.x, target.y - 58 + bob);
  ctx.lineTo(target.x - 21, target.y - 104 + bob);
  ctx.lineTo(target.x + 21, target.y - 104 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#5c3d00';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', target.x, target.y - 76 + bob);
}

export function drawWorld(ctx, state, cam, viewW, viewH) {
  const zoom = state.zoom;
  const view = { x: cam.x, y: cam.y, w: viewW / zoom, h: viewH / zoom };
  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(-cam.x, -cam.y);

  drawTerrain(ctx, view, state.t);
  drawPeaks(ctx, view);
  drawRuinsAndCave(ctx, view);

  // ground details
  for (const g of SCENERY.grass) {
    if (!inView(g.x, g.y, view, 60)) continue;
    ctx.strokeStyle = 'rgba(46,110,52,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x - 5 * g.s, g.y - 13 * g.s);
    ctx.moveTo(g.x + 5, g.y);
    ctx.lineTo(g.x + 9 * g.s, g.y - 11 * g.s);
    ctx.stroke();
  }
  for (const f of SCENERY.flowers) {
    if (!inView(f.x, f.y, view, 40)) continue;
    ellipse(ctx, f.x, f.y, 5, 5, f.c);
    ellipse(ctx, f.x, f.y, 2, 2, '#fff7cc');
  }
  // fences
  ctx.fillStyle = '#a9744f';
  for (const f of SCENERY.fences) {
    if (!inView(f.x, f.y, view, 80)) continue;
    ctx.fillRect(f.x - 4, f.y - 26, 8, 30);
    ctx.fillRect(f.x - 26, f.y - 20, 52, 6);
  }

  // depth-sorted upright things
  const uprights = [];
  for (const b of BUILDINGS) if (inView(b.x, b.y, view, 340)) uprights.push({ y: b.y + b.h / 2, draw: () => drawBuilding(ctx, b) });
  if (inView(WINDMILL.x, WINDMILL.y, view, 420)) uprights.push({ y: WINDMILL.y + 92, draw: () => drawWindmill(ctx, state.t) });
  if (inView(BEACON.x, BEACON.y, view, 760)) uprights.push({ y: BEACON.y + 60, draw: () => drawBeacon(ctx, state.t, state.beaconLit) });
  for (const p of SCENERY.pines) if (inView(p.x, p.y, view, 160)) uprights.push({ y: p.y, draw: () => drawPine(ctx, p) });
  for (const tr of SCENERY.trees) if (inView(tr.x, tr.y, view, 170)) uprights.push({ y: tr.y, draw: () => drawTree(ctx, tr) });
  for (const r of SCENERY.rocks) if (inView(r.x, r.y, view, 120)) uprights.push({ y: r.y, draw: () => drawRock(ctx, r) });
  for (const lamp of SCENERY.lamps) {
    if (!inView(lamp.x, lamp.y, view, 120)) continue;
    uprights.push({
      y: lamp.y,
      draw: () => {
        ctx.strokeStyle = '#3d405b';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(lamp.x, lamp.y); ctx.lineTo(lamp.x, lamp.y - 58); ctx.stroke();
        ellipse(ctx, lamp.x, lamp.y - 66, 11, 13, state.darkness > 0.25 ? '#ffe29a' : '#e9edc9');
      },
    });
  }
  for (const p of state.pickups) {
    if (p.taken || !inView(p.x, p.y, view, 80)) continue;
    uprights.push({ y: p.y, draw: () => drawPickup(ctx, p, state.t) });
  }
  for (const c of CRYSTALS) {
    if (state.crystals.has(c.id) || !inView(c.x, c.y, view, 200)) continue;
    uprights.push({ y: c.y, draw: () => drawCrystal(ctx, c, state.t) });
  }
  for (const a of state.animals) {
    if (!inView(a.x, a.y, view, 140)) continue;
    uprights.push({ y: a.y + (a.kind === 'bird' ? 70 : 0), draw: () => drawAnimal(ctx, a, state.t) });
  }
  for (const n of state.npcs) {
    if (!inView(n.x, n.y, view, 160)) continue;
    uprights.push({
      y: n.y,
      draw: () => {
        drawPerson(ctx, n.x, n.y, {
          color: n.color, hat: n.hat, dir: n.dir,
          walkPhase: n.walkPhase, moving: Math.hypot(n.tx - n.x, n.ty - n.y) > 8,
          scale: n.id === 'kid' ? 0.78 : 0.95,
        });
        ctx.font = '700 20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        const w = ctx.measureText(n.name).width + 18;
        ctx.fillStyle = 'rgba(24,36,28,0.66)';
        roundRect(ctx, n.x - w / 2, n.y - 132, w, 29, 14);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(n.name, n.x, n.y - 111);
      },
    });
  }
  uprights.push({ y: state.buggy.y + 26, draw: () => drawBuggy(ctx, state.buggy, state.driving, state.t) });
  if (!state.driving) {
    uprights.push({
      y: state.player.y,
      draw: () => drawPerson(ctx, state.player.x, state.player.y, {
        color: '#118ab2', hat: '#ffd166', dir: state.player.dir,
        walkPhase: state.player.walkPhase, moving: state.player.moving,
        scale: 1.08, backpack: true,
      }),
    });
  }
  uprights.sort((a, b) => a.y - b.y);
  for (const u of uprights) u.draw();

  // particles (dust, sparkles, beacon embers)
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.85;
    ellipse(ctx, p.x, p.y, p.size, p.size * 0.8, p.color);
  }
  ctx.globalAlpha = 1;

  drawLandmarkLabels(ctx, view, state.discovered);
  drawObjectiveMarker(ctx, state.objective, state.t);

  // drifting cloud shadows
  ctx.fillStyle = 'rgba(40,70,60,0.10)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 977 + state.t * 26) % (WORLD.w + 900)) - 450;
    const cy = 500 + ((i * 613) % 2700);
    if (!inView(cx, cy, view, 520)) continue;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 330, 105, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 190, cy + 34, 220, 80, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // day / night grade + lamp glow, in screen space
  if (state.darkness > 0.02) {
    ctx.fillStyle = `rgba(18,24,64,${(state.darkness * 0.42).toFixed(3)})`;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glowAt = (x, y, r, alpha) => {
      const sx = (x - cam.x) * zoom, sy = (y - cam.y) * zoom;
      if (sx < -r || sy < -r || sx > viewW + r || sy > viewH + r) return;
      const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, r);
      g.addColorStop(0, `rgba(255,214,120,${alpha})`);
      g.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    };
    for (const lamp of SCENERY.lamps) glowAt(lamp.x, lamp.y - 66, 130 * zoom, 0.35 * state.darkness);
    if (state.beaconLit) glowAt(BEACON.x, BEACON.y - 148, 340 * zoom, 0.5);
    glowAt(state.player.x, state.player.y - 40, 150 * zoom, 0.22 * state.darkness);
    ctx.restore();
  }
  // warm vignette to frame the distance
  const vg = ctx.createRadialGradient(viewW / 2, viewH / 2, viewH * 0.42, viewW / 2, viewH / 2, viewH * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(20,34,24,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, viewW, viewH);
}
