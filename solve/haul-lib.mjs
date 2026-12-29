// The Long Haul: machines to try and a driver that behaves like a person. Used by solve/haul.mjs and test/haul.mjs.
import Factory from '../game/vendor/box2d.js'; import * as M from '../game/js/model.js'; import { Run, HZ } from '../game/js/haul/run.js'; import { roadOf, rulesOf, cart, CHAPTERS } from '../game/js/haul/chapters.js'; import * as Shop from '../game/js/haul/shop.js'; import * as J from '../game/js/haul/journey.js';
export const B = await Factory(); export { M, Shop, J, cart, roadOf, rulesOf, CHAPTERS, Run, HZ };
export const journey = (ch, spot, d, o = {}) => Object.assign(J.begin(ch, 'main', { coins: 0, d }), { spot, top: spot, ...o });
const ends = run => { let a = 1e9, b = -1e9; for (const p of run.crew) { const w = run.sim.part(p.id); for (const q of p.k === 'w' ? [[w.x - p.r], [w.x + p.r]] : p.pts.map(q => M.toWorld(w, q))) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); } } return [a, b]; };
// Full ahead. Stuck: back up and take a run at it. On a lift or a ferry: stand still until it is there. In front of a press: wait until it has come down.
// plan: extra lever moves, { at: metres from the garage, lever, v, secs, stop }. seed: how patient this driver is.
export function drive(run, { max = 90, seed = 0, plan = [], until = 'arrive', trace } = {}) {
  let back = 0, since = 0, best = -1e9, last = null; const L = run.level, lifts = L.movers.map((m, i) => ({ m, i })).filter(o => o.m.k === 'ferry'), slams = L.movers.map((m, i) => ({ m, i })).filter(o => o.m.k === 'slam'), todo = plan.map(p => ({ ...p })), rec = [], wait0 = (seed * 0.37) % 1.5; let key = '', hold = wait0;
  while (run.sim.t < max) {
    const s = run.sim, n = run.n; if (n % 6 === 0) {
      const v = [0, 0, 0, 0], [a, b] = ends(run); let go = 1; if (hold > 0) { hold -= 0.05; go = 0; }
      if (run.x > best + 0.05) { best = run.x; since = s.t; } if (back > 0) { back -= 0.05; go = -1; } else if (go && s.t - since > 2.5 + (seed % 3) * 0.6) { back = 1.2 + (seed % 4) * 0.4; since = s.t + back; }
      for (const o of lifts) { const q = s.mover(o.i), m = o.m, x0 = m.deck[0] + q.x, x1 = x0 + m.deck[2], done = Math.abs(q.x - m.to[0]) + Math.abs(q.y - m.to[1]) < 0.02, rest = Math.abs(q.x) + Math.abs(q.y) < 0.02; if (b > x0 + 0.1 && a < x1 && !done) { if (!rest || (a > x0 - 0.05 && b > x1 - 0.35)) { go = 0; back = 0; since = s.t; } else if (b > x1 - 0.12 && m.to[0]) { go = 0; since = s.t; } } if (rest === false && b > m.deck[0] - 0.9 && b < m.deck[0] + 0.2 && a < m.deck[0] && !done) { go = b > m.deck[0] - 0.5 ? -0.3 : 0; since = s.t; } }
      for (const o of slams) { const m = o.m, x0 = Math.min(...m.pts.map(p => p[0])), x1 = Math.max(...m.pts.map(p => p[0])), u = (s.t / m.period + (m.phase || 0)) % 1; if (b > x0 - 0.35 && b < x0 + 0.1 && !(u > 0.86 || u < 0.12)) { go = 0; since = s.t; } }
      for (const p of todo) { if (p.done) continue; if (!p.on && run.x >= p.at && (p.lift == null || true)) { p.on = true; p.t = s.t; } if (p.on) { if (s.t - p.t >= p.secs) p.done = true; else { if (p.lever != null) v[p.lever] = p.v; if (p.go != null) { go = p.go; since = s.t; back = 0; } } } }
      v[0] = v[0] || go; for (let i = 0; i < 4; i++) s.levers[i] = v[i]; const k = v.map(z => Math.round(z * 50)).join(); if (k !== key) { rec.push(`${n / 6}:${k}`); key = k; }
    }
    run.step(); trace?.(run); for (const e of run.events) { if (e.k === 'fell') return { ok: false, why: 'fell', x: run.x, t: s.t, events: run.events }; if (e.k === until && !e.back) last = e; } if (last) return { ok: true, t: s.t, x: run.x, track: rec.join(';'), events: run.events, peak: Math.max(0, ...s.peaks().values()) };
  } return { ok: false, why: run.torn ? 'torn' : 'stuck', x: best, t: run.sim.t, events: run.events };
}
export function attempt(ch, spot, d, o = {}) { const run = new Run(B, roadOf(ch), o.j || journey(ch, spot, d, o.state), { ...rulesOf(ch), ...o.rules }); const r = drive(run, o); run.end(); return r; }
// ---------- the carts to try ----------
export const RADII = [0.2, 0.26, 0.34, 0.42, 0.5];
export function* carts({ mats = ['wood', 'steel'], radii = RADII, watts = [40, 80, 160, 320, 480], lens = [1.5, 2.1, 2.8, 3.6], lays = ['rear', 'all', 'three', 'four'] } = {}) {
  for (const mat of mats) for (const r of radii) for (const w of watts) for (const lay of lays) for (const len of lens) { if (lay === 'three' && len < 4.4 * r + 0.5) continue; if (lay === 'four' && len < 6.6 * r + 0.5) continue; if (len < 2 * r + 0.6) continue; const a = r < 0.3 ? 0.2 : 0.25, z = len - a, n = { four: 4, three: 3, all: 2, rear: 1 }[lay], W = size(w / n), wheels = n > 2 ? Array.from({ length: n }, (_, i) => [a + (z - a) * i / (n - 1), r, W]) : [[a, r, W], [z, r, lay === 'rear' ? 0 : W]]; yield { name: `${mat} ${len} m, r ${r}, ${n} x ${W} W`, o: { len, mat, wheels } }; } }
const size = w => Shop.WATTS.reduce((a, b) => Math.abs(b - w) < Math.abs(a - w) ? b : a);
// A cart with a bed for a crate: between two wheels where there is room, otherwise on a shelf above them. Two posts keep the crate in. at: where the crate stands. null: does not fit.
export function crateCart(o, box, on = 0.5) {
  const d = cart(o), [deck] = d.parts, x0 = o.x0 ?? 1, top = deck.y + 0.05, l = box.w + 0.1, ws = o.wheels.map(w => [w[0] - w[1], w[0] + w[1]]).sort((a, b) => a[0] - b[0]), gap = ws.slice(1).map((w, i) => [ws[i][1] + 0.02, w[0] - 0.02]).filter(g => g[1] - g[0] >= l - 0.06).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0]; let y = top, c = gap && Math.min(gap[1] - l / 2 + 0.03, Math.max(gap[0] + l / 2 - 0.03, o.len * on));
  if (!gap) { c = Math.max(l / 2, Math.min(o.len - l / 2, o.len * on)); const s = 2 * Math.max(...o.wheels.map(w => w[1])) + 0.04; if (l > o.len + 0.01) return null; const shelf = M.addPlate(d, [[x0 + c - l / 2 - 0.06, s], [x0 + c + l / 2 + 0.06, s], [x0 + c + l / 2 + 0.06, s + 0.06], [x0 + c - l / 2 - 0.06, s + 0.06]], { m: o.mat, l: 1 }); y = s + 0.06; d.shelf = shelf; }
  const shelf = d.shelf; delete d.shelf; for (const side of [-1, 1]) { const x = x0 + c + side * (l / 2 + 0.03), lo = top - 0.08, hi = y + 0.26, p = M.addPlate(d, [[x - 0.03, lo], [x + 0.03, lo], [x + 0.03, hi], [x - 0.03, hi]], { m: o.mat, l: 0 }); M.addJoint(d, 'weld', [x, top - 0.04], [deck, p]); if (shelf) M.addJoint(d, 'weld', [x, y - 0.03], [shelf, p]); }
  return { d, at: [+(x0 + c).toFixed(3), +(y + box.h / 2 + 0.005).toFixed(3)] };
}
export const costOf = d => Math.ceil(Shop.total(Shop.bill(d)));
// ---------- machines driven by a script ---------- f: a generator that is called with c and yields once per 1/20 s. until: ends the run as soon as this event has happened.
export function act(run, f, { max = 120, until = e => e.k === 'arrive' && !e.back } = {}) {
  const s = run.sim, rec = [], v = [0, 0, 0, 0]; let key = '0,0,0,0', done = null;
  const c = { run, s, v, get x() { return run.x; }, tip: (id, q) => M.toWorld(s.part(id), q),
    *wait(t) { yield* c.hold(0, 0, t); }, *hold(l, k, t) { const e = s.t + t; while (s.t < e) { v[l] = k; yield; } v[l] = 0; }, *until(g, t = 20) { const e = s.t + t; while (!g(run)) { if (s.t > e) { c.late = true; return; } yield; } },
    *drive(x, { max: m = 1, k = 2.5, tol = 0.04, t = 25 } = {}) { const e = s.t + t; for (;;) { const d = x - run.x; if (Math.abs(d) < tol) break; if (s.t > e) { c.late = true; break; } v[0] = Math.sign(d) * Math.min(m, Math.max(0.1, Math.abs(d) * k)); yield; } v[0] = 0; yield; }, // you, to this place
    *on({ x = 1e3, ...o } = {}) { yield* c.until(r => (v[0] = o.max ?? 1, r.x > x), o.t ?? 60); v[0] = 0; } }; // on: just keep going
  const g = f(c); let over = false;
  while (s.t < max) {
    if (run.n % 6 === 0) { if (!over) over = !!g.next().done; for (let i = 0; i < 4; i++) s.levers[i] = Math.round(v[i] * 50) / 50; const k = v.map(z => Math.round(z * 50)).join(); if (k !== key) { rec.push(`${run.n / 6}:${k}`); key = k; } }
    run.step(); for (const e of run.events) { if (e.k === 'fell') return { ok: false, why: 'fell', x: run.x, t: s.t, events: run.events }; if (until(e, run)) done = e; } if (done) return { ok: true, t: s.t, x: run.x, track: rec.join(';'), events: run.events, peak: Math.max(0, ...s.peaks().values()) }; if (over && !run.sim.levers.some(Boolean) && s.t > max - 1) break;
  } return { ok: false, why: run.torn ? 'torn' : 'stuck', x: run.x, t: s.t, events: run.events, late: c.late };
}
