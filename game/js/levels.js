// Playable levels. Metres, y up. A solid is a closed outline; floor() closes a ground line underneath.
// goals: [x, y, width, height]. cargo x,y is the middle of the crate or ball.
// par.parts and par.time are the star targets. kit = the only parts you get.
import { floor, block, crate, ball } from './levels/parts.js';
import { SETTLED } from './levels/settled.js'; import { PARS } from './levels/pars.js'; import { TIERS } from './levels/tiers.js';
import { W2 } from './levels/w2.js'; import { W3 } from './levels/w3.js'; import { W4 } from './levels/w4.js'; import { W5 } from './levels/w5.js'; import { W6 } from './levels/w6.js'; import { W7 } from './levels/w7.js'; import { W8 } from './levels/w8.js';
import { W9 } from './levels/w9.js'; import { W10 } from './levels/w10.js'; import { W11 } from './levels/w11.js';

export const LEVELS = {
  0: { view: [-1, -0.8, 15, 6.6], solids: [floor([[-8, 0], [22, 0]])], cargo: [crate(8, 0, 0.7, 0.6, 25, { knob: true }), crate(9.4, 0, 0.7, 0.6, 25), ball(11, 0.3), crate(12.2, 0, 0.7, 0.5, 30, { metal: true })], goals: [],
    tip: 'Free build. No goal, no limits. Try anything.' },
  1: { view: [-0.5, -0.4, 10.4, 6], zone: [0.8, 3, 2.9, 2.4], solids: [floor([[-3, 3], [3.86, 3], [6.8, 1], [9.2, 1], [9.2, 2.2], [13, 2.2]])], cargo: [ball(3.75, 3.3)], goals: [[7.3, 1, 1.9, 1.2]], par: { parts: 1, time: 6 }, tools: ['pose', 'plate'],
    tip: 'Pick Plate and drag out a rectangle above the left side of the ball. Then press Play.' },
  2: { view: [-1, -0.8, 14, 5.4], zone: [-0.4, 2, 3.6, 2.6], solids: [floor([[-4, 3], [1.4, 3], [6.4, 0], [13, 0], [13, 1.4], [17, 1.4]])], cargo: [ball(8, 0.3, 0.3, 12)], goals: [[11, 0, 2, 1.3]], par: { parts: 3, time: 8 }, tools: ['pose', 'plate', 'wheel', 'pin'],
    tip: 'Drop two wheels onto a plate. Wheels pin themselves to whatever is behind them.' },
  3: { view: [-0.8, -0.8, 12.6, 4.8], zone: [0, 0, 3.8, 2], solids: [floor([[-6, 0], [11.4, 0], [11.4, 1.2], [16, 1.2]])], cargo: [crate(4.6, 0, 0.9, 0.7, 22)], goals: [[9.2, 0, 2.2, 1.3]], par: { parts: 4, time: 9 },
    tip: 'Tap a wheel with the Motor tool to power it.' },
  4: { view: [-0.8, -0.8, 12.6, 4.8], zone: [0, 0, 3.8, 2], solids: [floor([[-6, 0], [11.4, 0], [11.4, 1.2], [16, 1.2]]), block(5.2, 0.6, 2.6, 0.7)], cargo: [crate(4.5, 0, 0.8, 0.45, 14)], goals: [[9.2, 0, 2.2, 1.3]], par: { parts: 4, time: 9 },
    tip: 'The beam is 60 cm off the floor. Everything has to fit under it.' },
  5: { view: [-0.8, -0.8, 17, 5.6], zone: [0, 0, 3.8, 2], solids: [floor([[-6, 0], [16, 0], [16, 1.2], [20, 1.2]])], cargo: [crate(4.6, 0, 0.8, 0.7, 20)], goals: [[13.8, 0, 2.2, 1.3]], par: { time: 14 }, kit: { plate: 2, wheel: 1, motor: 1 },
    tip: 'One wheel is enough if something else can drag along behind.' },
  6: { view: [-0.8, -0.8, 13, 5], zone: [0, 1, 3.8, 2.8], solids: [floor([[-6, 1], [4.2, 1], [6.2, 0.2], [8.2, 1], [12, 1], [12, 2.4], [16, 2.4]])], cargo: [ball(1.9, 2.7)], goals: [[9.6, 1, 2.4, 2]], par: { parts: 5, time: 11 },
    tip: 'The ball drops when you press Play. Give it something to land in.' },
  7: { view: [-1.4, -0.8, 12, 4.8], zone: [1.2, 0, 3.8, 3.2], solids: [floor([[-6, 1.6], [-0.6, 1.6], [-0.6, 0], [16, 0]])], cargo: [crate(0.3, 0, 0.7, 0.55, 20, { knob: true })], goals: [[8, 0, 2.4, 1.4]], par: { parts: 6, time: 16 },
    tip: 'The crate is behind you and has a knob on top. An arm that falls over it can hook on.' },
  8: { view: [-0.8, -0.8, 14.4, 5.4], zone: [0, 0, 3.4, 2], solids: [floor([[-6, 0], [5.4, 0], [10.9, 2], [14, 2], [14, 3.4], [18, 3.4]])], cargo: [crate(4.3, 0, 0.9, 0.7, 26)], goals: [[11.8, 2, 2.2, 1.5]], par: { parts: 5, time: 14 },
    tip: 'Wheels spin when the machine is too light. A bigger steel plate gives them more grip.' },
  9: { view: [-0.8, -0.6, 9.6, 5.4], zone: [0, 2, 3, 2.8], solids: [floor([[-6, 2], [6, 2], [6, 0], [8.4, 0], [8.4, 2], [13, 2]])], cargo: [3.22, 3.75, 4.28, 4.81, 5.34].map(x => ball(x, 2.18, 0.18, 2, { friction: 0.02 })), goals: [[6, -0.1, 2.4, 1.9]], par: { time: 8 }, kit: { plate: 3, motor: 1 },
    tip: 'Pin an arm to something heavy and spin it.' },
  10: { view: [-0.8, -3.2, 15, 4.2], zone: [0, 0, 3.8, 2.2], solids: [floor([[-6, 0], [5.6, 0], [7, 0.32], [8.4, 0], [10.4, 0], [10.4, -2.6], [12, -2.6], [12, 0], [18, 0]])], cargo: [crate(4.6, 0, 0.8, 0.8, 12)], goals: [[10.4, -2.6, 1.6, 1.5]], par: { parts: 5, time: 12 },
    tip: 'Over the bump, then down the hole. Your machine does not have to survive.' },

  21: { view: [-1.4, -0.8, 8.4, 3.8], zone: [0, 0, 3, 1.8], solids: [floor([[-6, 2], [0, 2], [0, 0], [14, 0]])], anchors: [[0.12, 0.45], [0.12, 1.2]], cargo: [crate(3.5, 0, 0.8, 0.7, 40)], goals: [[4.3, 0, 1.9, 1.3]], par: { parts: 2, time: 6 },
    tip: 'Drag with the Cylinder tool from the blue bolt to a plate. Then hold lever B.' },
  22: { view: [-0.6, -0.8, 9.6, 4.6], zone: [0, 0, 5.1, 3], solids: [floor([[-6, 0], [5.1, 0], [5.1, 1.6], [8.4, 1.6], [8.4, 3], [13, 3]])], cargo: [ball(2, 1.5, 0.3, 10)], goals: [[6.2, 1.6, 2.2, 1.5]], par: { parts: 3, time: 8 },
    tip: 'Let go of the lever and the cylinder stays put.' },
  23: { view: [-0.8, -1.8, 13.4, 4.6], zone: [0, 0, 4, 2.6], solids: [floor([[-6, 0], [9, 0], [9, -1.2], [11.4, -1.2], [11.4, 0.6], [18, 0.6]])], cargo: [ball(1.3, 2.2, 0.2, 5), ball(1.8, 2.2, 0.2, 5), ball(2.3, 2.2, 0.2, 5)], goals: [[9, -1.2, 2.4, 1.2]], par: { parts: 7, time: 15 },
    tip: 'Lever A drives, lever B tips. Stop at the edge.' },
  24: { view: [-0.8, -0.8, 13.6, 4.8], zone: [0, 0, 4.4, 3.2], solids: [floor([[-6, 0], [10.6, 0], [10.6, 1.7], [16, 1.7]]), block(5.6, 1.75, 1.6, 2.6)], cargo: [crate(3.2, 1.9, 0.7, 0.5, 15)], goals: [[9.2, 1.7, 1.8, 1.4]], par: { parts: 9, time: 18 },
    tip: 'Low enough for the beam, then high enough for the shelf.' },
  26: { view: [-0.8, -0.8, 11, 5.4], zone: [0.4, 0, 4, 1.9], solids: [floor([[-6, 0], [4.7, 0], [4.7, 2.7], [15, 2.7]])], cargo: [crate(2.4, 1.95, 0.8, 0.6, 25)], goals: [[1.2, 2.8, 2.6, 1.7]], par: { parts: 9, time: 10 },
    tip: 'Crossed bars need two layers. Put one set in Back and one in Front.' },
  44: { view: [-0.8, -0.8, 10.6, 4.4], zone: [0, 0, 2.5, 1.85], solids: [floor([[-6, 0], [16, 0]]), block(5.2, 0, 0.22, 1.2), block(5.9, 0, 1.6, 0.35)], cargo: [crate(4.3, 0, 0.5, 0.4, 5, { knob: true })], goals: [[5.9, 0.35, 1.6, 1]], par: { parts: 11, time: 25 },
    tip: 'Fold the crane with Pose until it fits, then unfold it once you are rolling.' },
};
Object.assign(LEVELS, W2, W3, W4, W5, W6, W7, W8, W9, W10, W11);
// Heaps of loose things start where they come to rest (worked out once by solve/settle.mjs).
for (const [id, list] of Object.entries(SETTLED)) for (const [kind, i, x, y, a] of list) Object.assign(LEVELS[id][kind][i], { x, y, a });
for (const [id, [time, parts]] of Object.entries(PARS)) if (!LEVELS[id].par) { LEVELS[id].par = parts ? { parts, time } : { time }; LEVELS[id].autoPar = true; }
for (const [id, l] of Object.entries(LEVELS)) { l.id = +id; if (+id > 30) l.quiet = true; } // quiet: no hint about cylinders that push the machine instead of the cargo

// Hard and Extreme are the same level with a few things changed (levels/tiers.js). A key is 12, 12h or 12x.
export const TIER = ['Normal', 'Hard', 'Extreme'], keyOf = (id, tier = 0) => id + ['', 'h', 'x'][tier], parseKey = k => { const m = /^(\d{1,3})([hx]?)$/.exec(k); return m && LEVELS[m[1]] ? [+m[1], ' hx'.indexOf(m[2] || ' ')] : null; };
export const withTier = (base, tier, { max, each, ...o }) => ({ ...base, ...o, par: undefined, key: keyOf(base.id, tier), tier, changed: { ...o, ...(max ? { max } : {}), ...(each ? { each } : {}) }, rules: { ...base.rules, ...o.rules, ...(max ? { max } : {}) }, cargo: each ? base.cargo.map(c => ({ ...c, ...each })) : base.cargo });
const made = new Map();
export function levelOf(id, tier = 0) { const base = LEVELS[id], t = tier && TIERS[id]?.[tier - 1], key = keyOf(id, tier); if (!tier || !base) return base; if (!t) return null; if (!made.has(key)) made.set(key, withTier(base, tier, t)); return made.get(key); }
