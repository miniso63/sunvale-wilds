// The Sunvale quest chain: a parcel, three sun crystals and a beacon.
// Each stage knows its objective marker, its tracker text and its dialogue,
// so the HUD route line always points somewhere meaningful.

import { landmark, CRYSTALS, BEACON } from './world.js';

export const STAGES = [
  {
    id: 'mayor',
    title: 'Talk to Mayor Mara',
    detail: 'in Sunvale Town plaza',
    target: () => ({ x: 2400, y: 2790, label: 'Mayor Mara' }),
  },
  {
    id: 'parcel',
    title: 'Deliver the parcel',
    detail: 'to Farmer Bram at Windmill Farm',
    target: () => ({ x: 3620, y: 2800, label: 'Farmer Bram' }),
  },
  {
    id: 'crystals',
    title: 'Gather 3 Sun Crystals',
    detail: 'Pinewood · Lake Miren · Old Ruins',
    target: (state) => {
      const left = CRYSTALS.filter((c) => !state.crystals.has(c.id));
      if (!left.length) return { x: BEACON.x, y: BEACON.y, label: 'Ember Peak' };
      // point at the nearest remaining crystal
      let best = left[0], bd = Infinity;
      for (const c of left) {
        const d = Math.hypot(c.x - state.player.x, c.y - state.player.y);
        if (d < bd) { bd = d; best = c; }
      }
      return { x: best.x, y: best.y, label: best.name };
    },
  },
  {
    id: 'beacon',
    title: 'Light the Ember Beacon',
    detail: 'climb to the peak, north of town',
    target: () => ({ x: BEACON.x, y: BEACON.y + 40, label: 'Ember Beacon' }),
  },
  {
    id: 'done',
    title: 'The valley glows again!',
    detail: 'free roam — find every landmark',
    target: (state) => {
      const unseen = ['town', 'farm', 'lake', 'forest', 'ruins', 'cave', 'peak']
        .map(landmark).find((l) => !state.discovered.has(l.id));
      return unseen
        ? { x: unseen.x, y: unseen.y, label: unseen.name }
        : { x: 2400, y: 2880, label: 'Sunvale Town' };
    },
  },
];

export const DIALOGUE = {
  mayor: [
    ['Mayor Mara', 'Oh, a traveler! Just in time — the Ember Beacon went dark last night.'],
    ['Mayor Mara', 'First, take this parcel of lamp oil to Farmer Bram at Windmill Farm, east of town.'],
    ['Mayor Mara', 'Your buggy is parked by the plaza. Press F to drive — roads are fastest!'],
  ],
  farmer: [
    ['Farmer Bram', 'Lamp oil! Mara thinks of everything. Now listen well, traveler.'],
    ['Farmer Bram', 'The beacon needs three Sun Crystals: one in Pinewood, one by Lake Miren, one in the Old Ruins.'],
    ['Farmer Bram', 'Follow the dashed route on your map. The valley is yours to cross — on foot or by buggy.'],
  ],
  crystal: [
    ['Sun Crystal', 'Warm light hums inside the crystal. It feels like bottled sunrise.'],
  ],
  beacon: [
    ['Ember Beacon', 'You set the three crystals into the iron crown. Light blooms over the whole valley!'],
    ['Ember Beacon', 'From Pinewood to Lake Miren, every window in Sunvale glows back. You did it, traveler.'],
  ],
  baker: [['Baker Pip', 'Berry tarts! Gather sunberries on the paths and I will trade you a smile.']],
  smith: [['Smith Ona', 'That buggy of yours? I tuned her myself. Mind the lake shore, she hates swimming.']],
  kid: [['Little Fern', 'I hid coins all over the valley! Bet you cannot find them all!']],
  fisher: [['Fisher Wren', 'Miren trout jump at dawn. The crystal by the dock? Take it, it scares the fish.']],
  logger: [['Logger Ash', 'Pinewood is thick this year. A crystal glows north of camp — mind the deer.']],
  sage: [['Sage Ivo', 'The Crystal Cave hums when the beacon burns. Come back and listen, traveler.']],
};

export function stageOf(state) {
  return STAGES[state.stage];
}

export function objective(state) {
  return stageOf(state).target(state);
}
