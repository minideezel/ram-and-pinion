// Looks for Hard and Extreme versions of a level by replaying its solving machine faster and faster and letting go of the levers at every
// possible moment, and noting where the cargo comes to rest. Every spot it reports was reached by a real run.
import * as shelf from './shelf.mjs'; import { createSim, HZ } from '../game/js/sim.js'; import { LEVELS } from '../game/js/levels.js'; import * as M from '../game/js/model.js'; import { cargoShapes } from '../game/js/shapes.js'; import { TICK } from '../game/js/track.js';
export const STEP = TICK / HZ, clampS = (x, a, b) => Math.max(a, Math.min(b, x));
export const readTrack = t => t ? t.split(';').map(s => { const [n, v] = s.split(':'); return [+n, v.split(',').map(Number)]; }) : [];
export const writeTrack = l => { const out = []; let last = '0,0,0,0'; for (const [n, v] of l) { const k = v.join(','); if (k !== last) { if (out.length && out.at(-1)[0] === n) out.pop(); out.push([n, k]); last = k; } } return out.map(([n, k]) => `${n}:${k}`).join(';'); };
// The shipped machine. Drives that run by themselves are put on lever A, so there is something to let go of.
export function machine(id, from = shelf.get(id)) {
  const { track } = from, d = M.clone(from.d), all = [...d.joints.filter(j => j.k === 'motor'), ...d.cyls]; let list = readTrack(track);
  if (all.length && all.every(x => x.mode === 'auto') && !LEVELS[id].rules?.auto) { for (const x of all) { x.mode = 'live'; x.lever = 0; } list = [[0, [50, 0, 0, 0]]]; } return { d, list, t: from.t };
}
// The same machine s times as fast: motors, cylinders and lever movements together.
export function faster({ d, list }, s, level, o = {}) {
  const r = level.rules || {}, e = M.clone(d); for (const j of e.joints) if (j.k === 'motor') { if (!r.speed) j.speed = clampS(Math.round(j.speed * s / 5) * 5, 30, 900); j.torque = clampS(Math.round(j.torque * (o.torque || Math.max(1, s)) / 10) * 10, 10, 1500); }
  for (const c of e.cyls) { c.out = clampS(+(c.out * s).toFixed(2), 0.05, 2); c.in = clampS(+(c.in * s).toFixed(2), 0.05, 2); c.force = clampS(Math.round(c.force * (o.torque || Math.max(1, s)) / 500) * 500, 500, r.force || 30000); }
  return { d: e, list: list.map(([n, v]) => [Math.round(n / (o.time || s)), v]) };
}
export const cut = (list, n) => [...list.filter(x => x[0] < n), [n, [0, 0, 0, 0]]];
const boxOf = (p, shapes) => { let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (const s of shapes) if (s.r) { a = Math.min(a, p.x - s.r); c = Math.max(c, p.x + s.r); b = Math.min(b, p.y - s.r); e = Math.max(e, p.y + s.r); } else for (const q of s.pts) { const [x, y] = M.toWorld(p, q); if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y; } return [a, b, c, e]; };
// Plays without a goal and writes down where everything is, 20 times a second.
export function film(B, level, d, list, T, goal = null) {
  const s = createSim(B, { ...level, goals: [], win: [], limit: undefined, ...goal }, M.clone(d)), shapes = level.cargo.map(cargoShapes), rows = [], buf = level.cargo.map(() => []); let i = 0, shock = 0, tilt = 0; const g = -(level.gravity ?? 9.8);
  for (let n = 0; n * STEP < T && !s.lost && !s.won; n++) {
    while (i < list.length && list[i][0] <= n) { for (let l = 0; l < 4; l++) s.levers[l] = list[i][1][l] / 50; i++; }
    for (let k = 0; k < TICK && !s.lost && !s.won; k++) { s.step(); if (level.cargo.length < 6) level.cargo.forEach((c, q) => { const v = s.velocity(q), h = buf[q]; h.push(v); if (h.length > 4) { const o = h.shift(); if (s.t > 0.1) shock = Math.max(shock, Math.hypot(v[0] - o[0], v[1] - o[1] - g * 4 / HZ)); } }); }
    rows.push({ t: s.t, b: level.cargo.map((_, q) => { const p = s.cargo(q); tilt = Math.max(tilt, Math.abs(p.a) * 57.3); return [...boxOf(p, shapes[q]), p.x, p.y]; }), shock, tilt, got: s.got });
  }
  const out = { rows, won: s.won, lost: s.lost, why: s.why, t: s.t, hash: String(s.hash()), shock, tilt }; s.destroy(); return out;
}
const goalOf = (level, q) => level.goals[level.cargo[q].g ?? 0], within = (b, g) => b[4] > g[0] && b[4] < g[0] + g[2] && b[5] > g[1] && b[5] < g[1] + g[3];
export const enters = (level, rows) => rows.findIndex(r => r.b.every((b, q) => within(b, goalOf(level, q))));
// The first moment everything is in the normal zone and stays put for `hold` seconds.
export function rest(level, rows, hold, eps = 0.012) {
  const w = Math.round(hold / STEP); for (let i = Math.max(0, enters(level, rows)); i + w < rows.length; i++) {
    const a = rows[i]; if (!a.b.every((b, q) => within(b, goalOf(level, q)))) continue; let j = i + 1; for (; j <= i + w; j++) if (rows[j].b.some((b, q) => b.some((v, k) => k < 4 && Math.abs(v - a.b[q][k]) > eps))) break;
    if (j > i + w) return { i, t: a.t, b: a.b.map((b, q) => [0, 1, 2, 3].map(k => { const v = rows.slice(i, i + w + 1).map(r => r.b[q][k]); return k < 2 ? Math.min(...v) : Math.max(...v); })), shock: rows[i + w].shock, tilt: rows[i + w].tilt };
  } return null;
}
// Goal boxes around where the cargo rests: `m` metres of room on each side, always standing on the floor of the normal zone.
export const boxes = (level, r, m, top = m) => level.goals.map((g, k) => { const bs = r.b.filter((_, q) => (level.cargo[q].g ?? 0) === k), x0 = Math.min(...bs.map(b => b[0])) - m, x1 = Math.max(...bs.map(b => b[2])) + m, y1 = Math.max(...bs.map(b => b[3])) + top, y0 = Math.min(g[1], Math.min(...bs.map(b => b[1])) - 0.02), f = x => Math.round(x * 100) / 100; return [f(x0), f(y0), f(x1 - x0), f(y1 - y0)]; });
export const walled = (level, r, d = 0.12) => r.b.some(b => { const y = (b[1] + b[3]) / 2; return [[b[0] - d, y], [b[2] + d, y]].some(p => level.solids.some(s => M.inside(s.pts, p))); });
export function hunt(B, id, { hold = 1, scales = [1, 1.15, 1.3, 1.5, 1.75, 2, 2.4, 3], step = 2 } = {}) {
  const level = LEVELS[id], base = machine(id), found = [];
  for (const s of scales) for (const time of s === 1 ? [1] : [s, 1]) {
    const m = faster(base, s, level, { time }), end = m.list.length ? m.list.at(-1)[0] : 0, T = Math.min(95, Math.max(end * STEP, base.t) + 14), free = film(B, level, m.d, m.list, T), at = enters(level, free.rows), add = (list, c) => { const r = rest(level, film(B, level, m.d, list, Math.min(T, c * STEP + 8)).rows, hold); if (r) found.push({ id, s, time, c, t: r.t, wall: walled(level, r), shock: r.shock, tilt: r.tilt, r, d: m.d, track: writeTrack(list) }); };
    if (at < 0) continue; let out = at; while (out < free.rows.length && free.rows[out].b.every((b, q) => within(b, goalOf(level, q)))) out++;
    for (let c = Math.max(1, at - 24); c <= Math.min(out + 4, at + 90); c += step) add(cut(m.list, c), c); add(cut(m.list, end + 1), end + 1); add(m.list, end + 1);
  }
  return found;
}
