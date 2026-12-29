// Makes the Extreme machine of some levels faster by trying small changes and keeping what helps. node solve/tune.mjs <ids>  -> /tmp/rp-tuned/<id>.json
import { fork } from 'node:child_process'; import { mkdirSync, writeFileSync } from 'node:fs';
const N = +(process.env.TRIES || 700);
// A small random change to speeds, timing or shape. rnd: repeatable random numbers.
export function nudge(M, H, level, { d, list }, rnd, shapes = true) {
  const r = level.rules || {}, e = M.clone(d); let l = list.map(([n, v]) => [n, [...v]]); const g = () => Math.exp((rnd() + rnd() - 1) * 0.6), pick = a => a[Math.floor(rnd() * a.length)], drives = [...e.joints.filter(j => j.k === 'motor'), ...e.cyls], c = H.clampS;
  for (let k = 1 + Math.floor(rnd() * 3); k > 0; k--) { const q = rnd();
    if (q < 0.4 && drives.length) { const x = pick(drives), all = rnd() < 0.5 ? drives.filter(y => y.lever === x.lever && (y.out == null) === (x.out == null)) : [x], f = g(), what = rnd(); for (const y of all) if (y.out == null) { if (what < 0.6 && !r.speed) y.speed = c(Math.round(y.speed * f), 30, 900); else y.torque = c(Math.round(y.torque * f / 10) * 10, 10, 1500); } else if (what < 0.4) y.out = c(+(y.out * f).toFixed(2), 0.05, 2); else if (what < 0.8) y.in = c(+(y.in * f).toFixed(2), 0.05, 2); else y.force = c(Math.round(y.force * f / 100) * 100, 500, r.force || 30000); }
    else if (q < 0.75 && l.length) { if (rnd() < 0.3) { const f = 0.85 + rnd() * 0.2, from = pick(l)[0]; l = l.map(([n, v]) => [n < from ? n : Math.round(from + (n - from) * f), v]); } else { const i = Math.floor(rnd() * l.length), by = Math.round((rnd() - 0.6) * 12); l = l.map(([n, v], j) => [j >= i ? Math.max(0, n + by) : n, v]); } }
    else if (shapes) { const p = pick(e.parts); if (p.k === 'p') { if (!e.joints.some(j => j.at.some(a => a.p === p.id)) && rnd() < 0.6) { p.x += (rnd() - 0.5) * 0.5; p.y += (rnd() - 0.5) * 0.5; } else { const v = pick(p.pts); v[0] += (rnd() - 0.5) * 0.16; v[1] += (rnd() - 0.5) * 0.16; } } else { const f = 0.9 + rnd() * 0.2; p.r = c(p.r * f, 0.08, 0.9); } } }
  l.sort((a, b) => a[0] - b[0]); return { d: e, list: l };
}
export const dice = s => () => { s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; s ^= s >>> 12; let t = Math.imul(s, 0x297a2d39); return ((t ^ (t >>> 15)) >>> 0) / 4294967296; };
if (process.send) {
  const H = await import('./hunt.mjs'), M = await import('../game/js/model.js'), P = await import('./pick.mjs'), { LEVELS, withTier } = await import('../game/js/levels.js');
  process.on('message', id => { let say = ''; try {
    const c = P.choose(id, 2, true), L = LEVELS[id]; if (!c.over) throw new Error(c.why); const level = withTier({ ...L, limit: undefined }, 2, c.over), rnd = dice(id * 7919 + (+process.env.SEED || 1)), goal = { goals: level.goals, win: level.win || [] }; let best = { d: c.p.d, list: H.readTrack(c.p.track) }, t = c.p.t; const from = t;
    for (let i = 0; i < N; i++) { const x = nudge(M, H, L, best, rnd); if (M.outsideZone(x.d, M.zonesOf(L)).length || M.overlaps(x.d).length || !M.validDesign(M.clone(x.d)) || M.dropLoose(M.clone(x.d)) || M.intoLevel(x.d, L).length) continue; const f = H.film(P.B, level, P.tidy(x.d), x.list, t, goal); if (f.won && f.t < t - 0.02) { const p = P.proves(level, x.d, H.writeTrack(x.list), t + 1); if (p.ok) { best = { d: P.tidy(x.d), list: x.list }; t = p.t; } } }
    writeFileSync(`/tmp/rp-tuned/${id}.json`, JSON.stringify({ d: best.d, track: H.writeTrack(best.list), goals: c.over.goals, t })); say = `${from}s -> ${t}s`; } catch (e) { say = e.message; } process.send({ id, say }); }); process.send({});
} else if (process.argv[1] === import.meta.filename) { mkdirSync('/tmp/rp-tuned', { recursive: true }); const ids = process.argv.slice(2).map(Number); for (let k = 0; k < 9; k++) { const w = fork(import.meta.filename); w.on('message', m => { if (m.id) console.log(m.id, m.say); const id = ids.shift(); if (id) w.send(id); else w.kill(); }); } }
