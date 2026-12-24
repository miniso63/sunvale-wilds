// Sunvale Wilds — world data: landmarks, roads, terrain features, colliders.
// Everything is placed by hand or by a seeded generator so every run of the
// game (and every screenshot scene) sees exactly the same valley.

export const WORLD = { w: 4800, h: 3600 };

export const LANDMARKS = [
  { id: 'town',   name: 'Sunvale Town',   x: 2400, y: 2880, icon: '⌂', color: '#ffd166' },
  { id: 'farm',   name: 'Windmill Farm',  x: 3620, y: 2720, icon: '✿', color: '#f4a261' },
  { id: 'lake',   name: 'Lake Miren',     x: 3920, y: 1480, icon: '≈', color: '#4cc9f0' },
  { id: 'forest', name: 'Pinewood Camp',  x: 880,  y: 1980, icon: '♣', color: '#7bc96f' },
  { id: 'ruins',  name: 'Old Ruins',      x: 1520, y: 920,  icon: '♜', color: '#cdb4db' },
  { id: 'cave',   name: 'Crystal Cave',   x: 2980, y: 1080, icon: '◆', color: '#90e0ef' },
  { id: 'peak',   name: 'Ember Peak',     x: 2400, y: 430,  icon: '▲', color: '#ff8fa3' },
];

export function landmark(id) {
  return LANDMARKS.find((l) => l.id === id);
}

// Road network: polylines the buggy loves and the minimap draws as routes.
export const ROADS = [
  // town -> farm
  [[2400, 2880], [2900, 2960], [3300, 2860], [3620, 2720]],
  // farm -> lake
  [[3620, 2720], [3820, 2250], [3880, 1850], [3780, 1560]],
  // town -> forest camp
  [[2400, 2880], [1900, 2720], [1400, 2400], [1050, 2150], [880, 1980]],
  // forest -> ruins
  [[880, 1980], [1050, 1500], [1300, 1150], [1520, 920]],
  // ruins -> cave -> peak approach
  [[1520, 920], [2100, 820], [2620, 900], [2980, 1080]],
  // town -> peak (the long north road, crosses the river on a bridge)
  [[2400, 2880], [2350, 2350], [2450, 1850], [2320, 1350], [2380, 900], [2400, 560]],
  // lake -> cave
  [[3780, 1560], [3450, 1320], [2980, 1080]],
  // cave -> peak
  [[2980, 1080], [2720, 760], [2400, 560]],
];

export const LAKE = { x: 4050, y: 1480, rx: 560, ry: 400 };
export const RIVER = [
  [3560, 1620], [3150, 1900], [2780, 2150], [2520, 2420],
  [2380, 2720], [2250, 3100], [2150, 3600],
];
export const BRIDGE = { x: 2385, y: 2680, angle: 0.12 };

// Deterministic pseudo-random generator (mulberry32) for scenery scatter.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dist(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function nearRoad(x, y, margin = 46) {
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.length; i++) {
      if (distToSegment(x, y, road[i][0], road[i][1], road[i + 1][0], road[i + 1][1]) < margin) return true;
    }
  }
  return false;
}

export function inLake(x, y, pad = 0) {
  const dx = (x - LAKE.x) / (LAKE.rx + pad);
  const dy = (y - LAKE.y) / (LAKE.ry + pad);
  return dx * dx + dy * dy < 1;
}

export function nearRiver(x, y, margin = 52) {
  for (let i = 0; i + 1 < RIVER.length; i++) {
    if (distToSegment(x, y, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]) < margin) return true;
  }
  return false;
}

// Buildings: houses in town, farmhouse + barn, camp cabins, ruins pillars.
// Each has a roof colour so the town reads as a place, not a grid of boxes.
export const BUILDINGS = [
  // Sunvale Town ring around the plaza
  { x: 2180, y: 2720, w: 150, h: 110, roof: '#e76f51', wall: '#fff3e0', label: 'Bakery' },
  { x: 2620, y: 2720, w: 150, h: 110, roof: '#2a9d8f', wall: '#fefae0', label: 'Inn' },
  { x: 2140, y: 3030, w: 140, h: 105, roof: '#e9c46a', wall: '#fff8e7', label: '' },
  { x: 2660, y: 3030, w: 140, h: 105, roof: '#bc6c25', wall: '#fefae0', label: 'Smithy' },
  { x: 2400, y: 2640, w: 190, h: 130, roof: '#9d4edd', wall: '#ffffff', label: 'Town Hall' },
  { x: 2050, y: 2880, w: 120, h: 95, roof: '#457b9d', wall: '#f1faee', label: '' },
  { x: 2750, y: 2880, w: 120, h: 95, roof: '#ef476f', wall: '#fff0f3', label: 'Market' },
  // Windmill Farm
  { x: 3500, y: 2860, w: 150, h: 110, roof: '#bc4749', wall: '#fff3e0', label: 'Farmhouse' },
  { x: 3780, y: 2880, w: 170, h: 120, roof: '#6a4c93', wall: '#f8edeb', label: 'Barn' },
  // Pinewood Camp cabins
  { x: 760, y: 1880, w: 120, h: 90, roof: '#386641', wall: '#e9edc9', label: 'Cabin' },
  { x: 1010, y: 2080, w: 120, h: 90, roof: '#606c38', wall: '#fefae0', label: '' },
  // Lake dock hut
  { x: 3520, y: 1420, w: 110, h: 85, roof: '#0077b6', wall: '#caf0f8', label: 'Dock Hut' },
];

export const WINDMILL = { x: 3620, y: 2620 };
export const BEACON = { x: 2400, y: 430 };
export const CAVE = { x: 2980, y: 1080 };
export const PLAZA = { x: 2400, y: 2880 };

// Sun crystals for the quest chain.
export const CRYSTALS = [
  { id: 'forest', x: 700, y: 1720, name: 'Pinewood Crystal' },
  { id: 'lake', x: 3560, y: 1640, name: 'Miren Crystal' },
  { id: 'ruins', x: 1520, y: 860, name: 'Ruins Crystal' },
];

// Scenery scatter, generated once with a fixed seed.
function scatter() {
  const rng = makeRng(20261224);
  const trees = [], pines = [], rocks = [], flowers = [], grass = [], lamps = [], fences = [];
  let guard = 0;
  while (pines.length < 340 && guard++ < 6000) {
    // dense pinewood in the west, thinning toward the middle
    const x = 120 + rng() * 1750;
    const y = 700 + rng() * 2400;
    if (nearRoad(x, y, 60) || inLake(x, y, 40)) continue;
    if (dist(x, y, 880, 1980) < 190) continue;
    pines.push({ x, y, s: 0.8 + rng() * 0.7, tone: rng() });
  }
  guard = 0;
  while (trees.length < 260 && guard++ < 6000) {
    const x = 150 + rng() * (WORLD.w - 300);
    const y = 650 + rng() * (WORLD.h - 800);
    if (nearRoad(x, y, 58) || inLake(x, y, 30) || nearRiver(x, y, 60)) continue;
    if (dist(x, y, PLAZA.x, PLAZA.y) < 330) continue;
    if (BUILDINGS.some((b) => Math.abs(x - b.x) < b.w / 2 + 60 && Math.abs(y - b.y) < b.h / 2 + 60)) continue;
    trees.push({ x, y, s: 0.75 + rng() * 0.65, tone: rng(), fruit: rng() < 0.3 });
  }
  guard = 0;
  while (rocks.length < 130 && guard++ < 4000) {
    const x = 120 + rng() * (WORLD.w - 240);
    const y = 300 + rng() * (WORLD.h - 450);
    if (nearRoad(x, y, 52) || inLake(x, y, 10)) continue;
    rocks.push({ x, y, s: 0.5 + rng() * 1.1, tone: rng() });
  }
  for (let i = 0; i < 900; i++) {
    const x = 80 + rng() * (WORLD.w - 160);
    const y = 620 + rng() * (WORLD.h - 760);
    if (inLake(x, y, 0) || nearRoad(x, y, 30)) continue;
    flowers.push({ x, y, c: ['#ffd166', '#ef476f', '#ffffff', '#c77dff'][Math.floor(rng() * 4)] });
  }
  for (let i = 0; i < 700; i++) {
    grass.push({ x: 60 + rng() * (WORLD.w - 120), y: 600 + rng() * (WORLD.h - 720), s: 0.6 + rng() });
  }
  // town lamps around the plaza and along the main street
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    lamps.push({ x: PLAZA.x + Math.cos(a) * 210, y: PLAZA.y + Math.sin(a) * 170 });
  }
  lamps.push({ x: 3620, y: 2760 }, { x: 880, y: 1920 }, { x: 3560, y: 1500 }, { x: 2400, y: 520 });
  // farm fences
  for (let i = 0; i < 14; i++) fences.push({ x: 3380 + i * 52, y: 3020 });
  for (let i = 0; i < 8; i++) fences.push({ x: 3380, y: 3020 - i * 46 });
  return { trees, pines, rocks, flowers, grass, lamps, fences };
}

export const SCENERY = scatter();

// Mountain silhouettes along the north edge (drawn big, behind everything).
export const PEAKS = [
  { x: 300, y: 430, w: 900, h: 560 },
  { x: 1150, y: 380, w: 1050, h: 660 },
  { x: 2400, y: 330, w: 1200, h: 760 },
  { x: 3600, y: 390, w: 1050, h: 640 },
  { x: 4500, y: 440, w: 900, h: 540 },
];

// Farm fields (coloured rectangles with crop rows).
export const FIELDS = [
  { x: 3380, y: 3020, w: 700, h: 330, color: '#e9c46a' },
  { x: 3900, y: 2400, w: 520, h: 380, color: '#a7c957' },
  { x: 1750, y: 3150, w: 560, h: 320, color: '#dde5b6' },
];

// Solid circles the player and buggy bump into.
export function colliders() {
  const list = [];
  for (const b of BUILDINGS) list.push({ x: b.x, y: b.y, r: Math.max(b.w, b.h) * 0.42 });
  list.push({ x: WINDMILL.x, y: WINDMILL.y, r: 62 });
  list.push({ x: BEACON.x, y: BEACON.y, r: 46 });
  for (const t of SCENERY.pines) list.push({ x: t.x, y: t.y, r: 16 * t.s });
  for (const t of SCENERY.trees) list.push({ x: t.x, y: t.y, r: 15 * t.s });
  for (const r of SCENERY.rocks) if (r.s > 0.85) list.push({ x: r.x, y: r.y, r: 20 * r.s });
  return list;
}
