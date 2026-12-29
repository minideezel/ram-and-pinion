// The Long Haul: machines built for one purpose, with somebody at the levers. They prove that the two stretches no plain cart can do, and every job along the road, can be done.
import { M, Shop, cart, costOf } from './haul-lib.mjs';
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], beam = ([a, b], [c, d], t) => { const l = Math.hypot(c - a, d - b), n = [-(d - b) / l * t / 2, (c - a) / l * t / 2]; return [[a - n[0], b - n[1]], [c - n[0], d - n[1]], [c + n[0], d + n[1]], [a + n[0], b + n[1]]]; };
const gear = (w, rpm, o) => ({ speed: rpm * 6, torque: Shop.torqueOf(w, rpm * 6), mode: 'live', dir: 1, ...o }), deckOf = d => d.parts[0], deckY = d => deckOf(d).y;
// A cart with an arm at its front that lies folded back on the deck. Lever B lifts it.
export function armCart({ len = 2.1, r = 0.26, w = 80, rpm = 40, arm = 1.5, aw = 40, arpm = 10, all = false, mat = 'wood' } = {}) {
  const d = cart({ len, mat, wheels: [[0.25, r, w], [len - 0.25, r, all ? w : 0]], rpm, x0: 0.6 }), y = deckY(d), P = [0.6 + len - 0.12, y], a = M.addPlate(d, beam([P[0] - arm + 0.06, y + 0.02], [P[0] + 0.05, y], 0.09), { m: mat, l: 0 }); M.addJoint(d, 'motor', P, [deckOf(d), a], gear(aw, arpm, { lever: 1 })); return { d, arm: a, P };
}
// A cart with a mast in the middle and a magnet on top that looks up. Lever C switches it.
export function mastCart({ len = 1.8, r = 0.26, w = 80, rpm = 40, top = 2.2, size = 0.5, all = true, mat = 'wood', at = 0.5 } = {}) {
  const d = cart({ len, mat, wheels: [[0.25, r, w], [len - 0.25, r, all ? w : 0]], rpm, x0: 0.6 }), y = deckY(d), x = 0.6 + len * at, m = M.addMagnet(d, x, top - size / 4, size, { a: Math.PI, l: 1, lever: 2 }), post = M.addPlate(d, rect(x - 0.05, y, 0.1, top - size / 4 - y), { m: mat, l: 0 }); M.addJoint(d, 'weld', [x, y], [deckOf(d), post]); M.addJoint(d, 'weld', [x, top - size / 2 + 0.03], [post, m]); return { d, mag: m };
}
// A cart with a stick that points up: top is its height above the ground.
export function stickCart({ top, len = 1.5, r = 0.26, w = 80, rpm = 40, all = false, mat = 'wood', at = 0.5, x0 = 0.6 }) { const d = cart({ len, mat, wheels: [[0.25, r, w], [len - 0.25, r, all ? w : 0]], rpm, x0 }), x = x0 + len * at, y = deckY(d), s = M.addPlate(d, rect(x - 0.04, y, 0.08, top - y), { m: mat, l: 0 }); M.addJoint(d, 'weld', [x, y], [deckOf(d), s]); return { d }; }
// A cart with a blade in front that lever B lifts over curbs and lowers behind the last one. up, down: the two moves.
export function plow({ len = 1.6, r = 0.34, w = 120, rpm = 30, all = true, mat = 'wood', reach = 0.4, high = 0.45, x0 = 0.5 }) {
  const d = cart({ len, mat, wheels: [[0.25, r, w], [len - 0.4, r, all ? w : 0]], rpm, x0 }), y = deckY(d), P = [x0 + len - 0.1, y], X = x0 + len + reach, b = M.addPlate(d, [[P[0] - 0.06, y - 0.05], [X - 0.1, y - 0.05], [X - 0.1, 0.05], [X, 0.05], [X, Math.max(high, y + 0.05)], [P[0] - 0.06, y + 0.05]], { m: mat, l: 0 }); M.addJoint(d, 'motor', P, [deckOf(d), b], gear(40, 10, { lever: 1 })); return { d };
}
export const sweep = (from, least, { up = 1, ...o } = {}) => ({ ...plow(o), least, plan: [{ at: 0, lever: 1, v: -1, secs: up }, { at: from, lever: 1, v: 1, secs: up, go: 0 }] });
// A loader: a bucket on an arm in front, lever B lifts it. It drives in with the bucket down, lifts, and carries what lies in it.
export function loader({ len = 1.7, r = 0.34, w = 160, rpm = 20, aw = 160, mat = 'wood', floor = 0.5, back = 0.35, x0 = 0.6 }) {
  const d = cart({ len, mat, wheels: [[0.25, r, w], [len - 0.35, r, w]], rpm, x0 }), y = deckY(d), P = [x0 + len - 0.1, y], X = x0 + len + 0.12, b = M.addPlate(d, [[P[0] - 0.06, y - 0.05], [X - 0.08, y - 0.05], [X - 0.08, 0.04], [X + floor, 0.015], [X + floor, 0.035], [X, 0.09], [X, y + back], [X - 0.08, y + back], [X - 0.08, y + 0.05], [P[0] - 0.06, y + 0.05]], { m: mat, l: 0 }); M.addJoint(d, 'motor', P, [deckOf(d), b], gear(aw, 5, { lever: 1 })); return { d };
}
export const scoop = (from, least, { up = 1.6, run = 0.9, ...o } = {}) => ({ ...loader(o), least, plan: [{ at: 0, lever: 1, v: -1, secs: up }, { at: from, lever: 1, v: 1, secs: up, go: 0 }, { at: from + run, lever: 1, v: -1, secs: up, go: 0.3 }] });
// A cart that pushes a loose plank along the ground: a peg behind the plank, both on the back layer, so the cart stands over it.
export function plankCart({ plank, len = 1.5, r = 0.26, w = 80, rpm = 40, mat = 'wood', x0 = 0.5, peg = 0.12, th = 0.06 }) { const d = cart({ len, mat, wheels: [[0.25, r, w], [len - 0.25, r, 0]], rpm, x0 }), y = deckY(d), p = M.addPlate(d, rect(x0 + peg, 0.02, 0.08, y - 0.02), { m: mat, l: 0 }); M.addJoint(d, 'weld', [x0 + peg + 0.04, y - 0.02], [deckOf(d), p]); const b = M.addPlate(d, rect(x0 + peg + 0.09, 0.005, plank, th), { m: 'wood', l: 0 }); return { d, plank: b }; }
const job = id => ({ until: e => e.k === 'job' && e.job.id === id });
export const STRETCHES = {
  '2-4': () => { const { d } = armCart({}); return { d, *f(c) { yield* c.drive(15.2); yield* c.hold(1, 1, 1.45); yield* c.until(r => (c.v[0] = 0.5, r.sim.buttons.some((b, i) => b && r.level.buttons[i].side)), 12); c.v[0] = 0; yield* c.hold(0, -1, 0.5); yield* c.hold(1, -1, 1.5); yield* c.on(); } }; },
  '5-2': () => { const { d } = mastCart({ size: 0.3, all: false, w: 80 }), car = r => r.sim.mover(r.level.movers.findIndex(m => m.k === 'cycle')).x; return { d, *f(c) { yield* c.drive(9.5, { max: 0.8 }); yield* c.until(r => r.sim.t > 9 && car(r) < 0.06, 20); yield* c.hold(2, 1, 0.3); yield* c.until(r => car(r) > 10, 12); yield* c.hold(2, -1, 0.3); yield* c.wait(0.4); yield* c.on(); } }; },
};
export const JOBS = {
  q1: () => { // a rake on a mast reaches over the ledge, comes down behind the boxes and pulls them into the yard
    const d = cart({ len: 2.2, wheels: [[0.35, 0.34, 80], [1.85, 0.34, 80]], rpm: 20, x0: 2.6 }), y = deckY(d), P = [3, 1.98], post = M.addPlate(d, rect(2.94, y, 0.12, P[1] - y + 0.06), { l: 0 }); M.addJoint(d, 'weld', [3, y], [deckOf(d), post]);
    const L = 2.55, arm = M.addPlate(d, [[P[0] + 0.1, P[1] - 0.05], [P[0] + 0.1, P[1] + 0.05], [P[0] - L, P[1] + 0.05], [P[0] - L, P[1] - 0.3], [P[0] - L + 0.08, P[1] - 0.3], [P[0] - L + 0.08, P[1] - 0.05]], { l: 2 }); M.addJoint(d, 'motor', P, [post, arm], gear(80, 5, { lever: 1 }));
    return { d, spot: 0, least: 3, until: (e, run) => run.j.got.length >= 3, max: 45, *f(c) { yield* c.hold(1, 1, 0.6); yield* c.until(r => (c.v[0] = -1, r.x < -0.55 || r.sim.t > 14), 20); c.v[0] = 0; yield* c.wait(0.3); yield* c.hold(1, -1, 0.7); yield* c.drive(3.5); } }; },
  q3: () => ({ ...stickCart({ top: 0.88, r: 0.34 }), spot: 2, ...job('q3'), *f(c) { yield* c.on(); } }),
  q4: () => ({ ...plankCart({ plank: 2.6 }), spot: 3, ...job('q4'), *f(c) { yield* c.until(r => (c.v[0] = 0.6, r.j.done.q4), 60); } }),
  q5: () => ({ ...scoop(9.7, 2, { run: 0.6, up: 1.8 }), spot: 4 }),
  h2: () => ({ ...stickCart({ top: 2.18, len: 1.5, r: 0.34, w: 160, at: 0.4 }), spot: 1, ...job('h2') }),
  h3: () => ({ ...sweep(26.6, 3, {}), spot: 2 }),
  m2: () => ({ ...scoop(9.3, 2, { r: 0.42, w: 240, run: 1, up: 1.8, mat: 'steel' }), spot: 1 }),
  m5: () => ({ ...stickCart({ top: 0.575, len: 1.5, r: 0.26, w: 80 }), spot: 4, ...job('m5') }),
  g4: () => ({ ...sweep(20, 3, {}), spot: 3 }),
  s1: () => ({ ...sweep(28, 3, { w: 160 }), spot: 0 }),
  p3: () => ({ ...sweep(30.4, 3, { w: 240, rpm: 60 }), spot: 2 }),
  p4: () => ({ ...plankCart({ plank: 3.75, len: 1.4, x0: 0.42, peg: 0.05, w: 120 }), spot: 3, ...job('p4'), *f(c) { yield* c.until(r => (c.v[0] = 0.5, r.j.done.p4), 60); } }),
};
