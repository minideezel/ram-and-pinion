import { kit, rect, hull, disc, beam, M, frame, add, turn, mount, pol, fork, crane, loader, scoop, R, hook, grab } from './kit.mjs';
const go = v => function* (c) { for (;;) { c.s.levers[0] = v; yield; } }, span = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1)), grid = (xs, ys) => xs.flatMap(x => ys.map(y => [x, y]));
const digger = (o = {}) => ({ P: [1.3, 1.1], L: 2.5, chassis: [[0.05, 0.25], [2.9, 0.25], [2.9, 0.42], [1.55, 0.55], [1.42, 1.22], [1.18, 1.22], [1.1, 1.55], [0.05, 1.55]], axles: [[0.5, 0.36], [2.6, 0.32]], armBox: [1.45, 2.6, 0.3, 0.4], ...o });
export default {
  61: () => {
    const trip = [{ x: 5.7, y: 0.31, b: 0 }, { x: 7.75, max: 0.7, time: 5 }, { b: 32, y: 0.5, give: 0.6 }, { x: 6.2, max: 0.5 }, { y: 2 }, { x: 8.3, max: 0.6, time: 5 }, { b: -45, vb: 60 }, { wait: 0.7 }, { x: 6.8, max: 0.7 }]; return loader(digger({ start: { y: 0.33, b: 0 }, path: [...trip, ...trip] }));
  },
  62: () => {
    const f = fork({ floor: 0, x0: 0, px: 2, py: 0.9, s: 0.45, L: 3.3, a0: -9.8, range: [-10, 26], d: 0.3, tine: 0.8, chassis: [[0.05, 0.25], [3.2, 0.25], [3.2, 0.45], [2.3, 0.6], [2.12, 1.48], [1.6, 1.9], [0.05, 1.9]], axles: [[0.5, 0.4], [2.85, 0.33]], mountBox: [2.15, 0.3, 0.9, 0.12] }), X = y => 8.9 - 0.42 - f.tipX(y);
    return { d: f.k.d, *run(c) { yield* f.to(c, X(0.08), { max: 0.5 }); yield* f.lift(c, 0.3, { rate: 0.5 }); yield* f.lift(c, 1.5, { rate: 0.8 }); yield* f.to(c, X(1.5) - 3.2, { max: 0.5 }); } };
  },
  63: () => tipper({ wheels: [[0.6, 0.32], [3.02, 0.32]], x: 10.57 - 3.34, speed: 130 }),
  64: () => { const k = kit(), p = k.cart([[0.05, 0.3], [2, 0.3], [4.25, 0.12], [4.35, 0.12], [4.35, 0.75], [4.25, 0.75], [2, 0.6], [1.5, 1.6], [0.05, 1.6]], [[0.45, 0.35], [1.75, 0.35]], { speed: 100, torque: 600 }); return { d: k.d, *run(c) { for (const x of [6.4, 7.3, 6.6, 7.55, 5]) yield* c.drive(p, x - 4.35 + p.x, { max: 0.6, t: 8 }); } }; },
  65: () => tipper({ wheels: [[2.55, 0.36]], skid: true, x: 8.95 - 3.42, speed: 220 }),
  66: () => {
    const k = kit(), ch = k.plate([[3.1, 0.1], [5.3, 0.1], [5.3, 0.17], [3.1, 0.17]], { l: 1 }); for (const x of [3.25, 4.25, 5.2]) k.wheel(ch, x, 0.12, 0.12, { lever: 0, speed: 200, torque: 300, l: 0 });
    const bar = 0.6, a = 10, P = [[3.45, 0.14], [4.65, 0.14]], f = t => q => add(P[0], turn(q, t)), up = P.map(p => add(p, pol(bar, a))), dk = k.plate([[3.95, 0.21], [5.35, 0.21], [5.35, 0.3], [3.95, 0.3]], { l: 1 });
    const m = mount(grid(span(3.15, 3.4, 4), [0.12, 0.14, 0.16]).concat(grid(span(4.2, 5.25, 12), [0.12, 0.14, 0.16])), grid(span(0.1, 0.55, 10), [0, 0.03, 0.06, 0.1, 0.14]), span(a, 36, 8).map(t => [q => q, f(t), P[0]]), { arm: 0.06 }); if (!m) throw new Error('jack');
    const b0 = k.plate(hull([[-0.03, -0.03], [-0.03, 0.03], [bar + 0.03, 0.03], [bar + 0.03, -0.03], m.b, add(m.b, [0.03, 0.02])]).map(f(a)), { l: 2 }), b1 = k.plate(beam(P[1], up[1], 0.06), { l: 2 }); k.pin(P[0], ch, b0); k.pin(P[1], ch, b1); k.pin(up[0], b0, dk); k.pin(up[1], b1, dk);
    const y = k.cyl(m.a, ch, f(a)(m.b), b0, { len: m.len, lever: 1, mode: 'live', out: 0.15, in: 0.15, force: 30000, l: 2 }); return { d: k.d, *run(c) { yield* c.len({ [y.id]: M.dist(m.a, f(33)(m.b)) }, { t: 5 }); yield* c.drive(ch, ch.x + 6.8, { max: 0.8 }); } };
  },
  68: () => {
    const k = kit(), C = [3.8, 1.75], T = 1.38, ps = [0, 1, 2].map(l => k.plate([0, 120, 240].flatMap(t => frame(C, t + 40 * l)([[0.25, -0.04], [T, -0.04], [T, 0.22], [T - 0.06, 0.22], [T - 0.06, 0.04], [0.25, 0.04]])), { l, m: 'steel' })); k.motor(C, null, ps[0], { lever: 1, speed: 60, torque: 1500, dir: -1 }); k.weld(add(C, [0.1, 0.05]), ps[0], ps[1]); k.weld(add(C, [-0.1, 0.05]), ps[1], ps[2]);
    return { d: k.d, max: 120, *run(c) { let was = 0, n = 0; for (;;) { const a = c.s.part(ps[0].id).a; n = Math.abs(a - was) < 0.02 ? n + 1 : 0; was = a; if (n > 8) { yield* c.hold(1, -1, 0.7); n = 0; } c.s.levers[1] = 1; yield; } } };
  },
  67: () => {
    const k = kit(), P = [1.7, 1.25], L = 3.4, H = 1.25, f = t => q => add(P, turn(q, t)), ch = k.plate([[0.05, 0.3], [2.35, 0.3], [2.35, 0.5], [1.95, 0.6], [1.9, 2.1], [0.6, 2.1], [0.5, 0.6], [0.05, 0.5]]); for (const x of [0.42, 2.02]) k.wheel(ch, x, 0.36, 0.36, { lever: 0, speed: 100, torque: 900, l: 1 });
    const m = mount(grid(span(1.8, 2.3, 6), [0.36, 0.44]), grid(span(0.5, 2.2, 10), [0, -0.1, 0.1]), span(-17, 14, 8).map(t => [q => q, f(t), P]), { arm: 0.25 }), t0 = 12, bm = k.plate([[-0.08, -0.08], ...(m.b[1] < -0.05 ? [add(m.b, [0, -0.08])] : []), [L - 0.06, -0.06], [L - 0.06, -H], [L, -H], [L + 0.06, 0.06], ...(m.b[1] > 0.05 ? [add(m.b, [0, 0.08])] : []), [-0.08, 0.08]].map(f(t0)), { l: 2 }); k.pin(P, ch, bm);
    const y = k.cyl(m.a, ch, f(t0)(m.b), bm, { len: m.len, lever: 1, mode: 'live', out: 0.6, in: 0.6, force: 20000, l: 0 }), Lt = t => M.dist(m.a, f(t)(m.b)), low = [[4.4, 0.05], [5.6, 0.08], [7.1, -0.82], [10, -0.85]];
    return { d: k.d, *run(c) { const ax = () => c.x(ch) - ch.x + P[0], tip = 8.4; yield* c.drive(ch, tip - L * Math.cos(16 * R) + H * Math.sin(16 * R) - P[0] + ch.x, { max: 0.6 }); yield* c.wait(0.5); yield* c.len({ [y.id]: Lt(-16) }, { t: 4 }); const e = c.s.t + 25; while (c.s.t < e) { const a = c.s.part(bm.id).a / R + t0, x = ax() + L * Math.cos(a * R) + H * Math.sin(a * R); let g = 0.05; for (let i = 0; i < 3; i++) if (x >= low[i][0] && x <= low[i + 1][0]) g = low[i][1] + (low[i + 1][1] - low[i][1]) * (x - low[i][0]) / (low[i + 1][0] - low[i][0]); const want = Math.asin((g + H - P[1]) / L) / R; c.s.levers[1] = (Lt(want) - c.s.len(y.id)) / 0.1; c.s.levers[0] = ax() > 1.75 ? -0.8 : 0; yield; } } };
  },
  69: () => {
    const k = kit(), P = [2.6, 1.55], ch = k.plate([[0.05, 0.3], [3.6, 0.3], [3.6, 0.5], [2.8, 0.7], [2.7, 1.65], [2.5, 1.65], [2.2, 1], [0.05, 1.3]]); k.wheel(ch, 0.5, 0.4, 0.4, { lever: 0, speed: 100, torque: 900, l: 1 }); { const w = k.d; const x = k.wheel(ch, 3.2, 0.36, 0.36); void w; void x; }
    const t0 = 165, f = q => add(P, turn(q, t0)), L = 1.8, arm = k.plate([[-0.08, -0.08], [L - 0.3, -0.08], [L - 0.3, -0.3], [L + 0.25, -0.3], [L + 0.25, 0.3], [L - 0.3, 0.3], [L - 0.3, 0.08], [-0.08, 0.08]].map(f), { l: 2 }); k.motor(P, ch, arm, { lever: 1, speed: 400, torque: 1500 });
    return { d: k.d, *run(c) {
      const A = () => { let a = (c.s.part(arm.id).a - c.s.part(ch.id).a) / R + t0; while (a < -120) a += 360; while (a > 240) a -= 360; return a; }, to = function* (want, v = 1, t = 1.5) { const e = c.s.t + t; while (c.s.t < e && Math.abs(A() - want) > 6) { c.s.levers[1] = Math.max(-v, Math.min(v, (A() - want) / 25)); yield; } };
      yield* c.drive(ch, 4.75 - 3.6 + ch.x, { max: 0.5, t: 5 }); for (const [x, low] of [[4.85, 5], [5.05, -5], [5.25, -10], [5.4, -18], [5.5, -25], [5.6, -30], [5.65, -35]]) { yield* c.drive(ch, x - 3.6 + ch.x, { max: 0.5, t: 2 }); yield* to(low, 1, 0.9); yield* to(130, 0.8); } yield* to(120, 1); yield* go(0.7)(c); } };
  },
  70: () => tipper({ wheels: [[0.6, 0.32], [3.1, 0.32]], speed: 260, *drive(c, ch, tilt) { for (let i = 0; i < 2; i++) { yield* c.drive(ch, ch.x - 0.2, { max: 0.4, t: i ? 8 : 1.5 }); yield* c.until(s => (s.levers[0] = -0.1, s.buttons[0]), 2); yield* c.hold(0, -0.1, 1.2); yield* c.drive(ch, 9.7 - 3.42 + ch.x, { max: 0.8, t: 9 }); yield* tilt(-57); yield* c.wait(0.8); yield* c.both(tilt(0), c.drive(ch, ch.x + 0.4, { max: 1, t: 8 })); } } }),
};
// a tipping truck (or a barrow with one wheel and a leg): the bed hinges at its front end
function tipper(o) {
  const k = kit(), P = [3, 0.88], f = t => q => add(P, turn(q, t)), bed = [[-2.35, 0], [0.12, 0], [0.58, 0.36], [0.53, 0.42], [0.08, 0.08], [-2.27, 0.08], [-2.35, 0.75], [-2.43, 0.75], [-2.43, 0]], ch = k.plate(o.skid ? [[0.55, 0.02], [0.7, 0.02], [0.8, 0.35], [2.8, 0.35], [3.12, 0.92], [2.9, 0.98], [2.5, 0.5], [0.6, 0.5]] : [[0.3, 0.3], [3.25, 0.3], [3.25, 0.5], [3.1, 0.95], [2.9, 0.95], [2.8, 0.5], [0.3, 0.5]]); for (const [x, r] of o.wheels) k.wheel(ch, x, r, r, { lever: 0, speed: o.speed, torque: 500, l: 0 });
  const m = mount(grid(span(0.7, 2.7, 14), [0.38, 0.45]), grid(span(-2.2, -0.4, 14), [0.03, -0.1, -0.2]), span(0, -58, 10).map(t => [q => q, f(t), P]), { arm: 0.2 }); if (!m) throw new Error('bed cylinder'); const low = m.b[1] < -0.01 ? [[m.b[0] - 0.12, 0], [m.b[0] - 0.05, m.b[1] - 0.05], [m.b[0] + 0.05, m.b[1] - 0.05], [m.b[0] + 0.12, 0]] : [], b = k.plate([bed[0], ...low, ...bed.slice(1)].map(f(0)), { l: 1 }); k.pin(P, ch, b);
  const y = k.cyl(m.a, ch, f(0)(m.b), b, { len: m.len, lever: 1, mode: 'live', out: 0.7, in: 0.7, force: 20000, l: 2 }); const tilt = c => t => c.len({ [y.id]: M.dist(m.a, f(t)(m.b)) }, { t: 6 }); if (o.drive) return { d: k.d, run: c => o.drive(c, ch, tilt(c)) }; return { d: k.d, *run(c) { yield* c.wait(o.wait ?? 1.2); yield* c.drive(ch, ch.x + o.x, { max: o.max ?? 0.8, t: 14 }); for (let i = 0; i < 6; i++) { yield* tilt(c)(-57); yield* c.wait(0.7); yield* tilt(c)(-44); } } };
}
