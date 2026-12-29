// Picks the Hard and Extreme rules for a level from the runs hunt-all.mjs found, and checks them against the real game.
import { existsSync, readFileSync } from 'node:fs'; import Factory from '../game/vendor/box2d.js'; import * as M from '../game/js/model.js'; import { LEVELS, withTier } from '../game/js/levels.js'; import * as H from './hunt.mjs';
export const B = await Factory(), half = x => Math.ceil(x * 2) / 2, clockFor = t => half(t * 1.15 + 0.4), r2 = x => Math.round(x * 100) / 100, tidy = d => JSON.parse(JSON.stringify(d, (k, x) => typeof x === 'number' ? Math.round(x * 1e4) / 1e4 : x));
// Does this machine beat this version, twice in exactly the same way?
export function proves(level, d, track, T = 95) { d = tidy(M.readDesign(tidy(d)) || d); const list = H.readTrack(track), P = []; if (M.outsideZone(d, M.zonesOf(level)).length) P.push('outside zone'); if (M.overlaps(d).length) P.push('overlap'); if (M.intoLevel(d, level).length) P.push('inside something'); P.push(...M.ruleBreaks(level, d)); const go = () => H.film(B, level, d, list, T, { goals: level.goals, win: level.win || [], limit: level.limit }), a = go(); if (!a.won) P.push(a.why || 'not solved'); else if (go().hash !== a.hash) P.push('not repeatable'); return { ok: !P.length, P, t: r2(a.t), d, track, shock: a.shock, tilt: a.tilt }; }
const upright = f => f.r.b.every((b, q) => { const c = LEVELS[f.id].cargo[q]; return c.k !== 'crate' || (b[2] - b[0] < c.w * 1.12 && !c.knob) || !!c.knob; });
function twist(level, over, f, kind) { // -> the extra rule, if this run lived up to it
  const crates = level.cargo.length && level.cargo.every(c => c.k === 'crate' && !c.tilt), tough = level.cargo.some(c => c.tough);
  if (kind === 'parts' && !level.kit) return { ...over, max: M.partCount(f.d) }; if (kind === 'steady' && crates && f.tilt < 24) return { ...over, each: { tilt: Math.max(15, Math.ceil(f.tilt * 1.3 / 5) * 5) } };
  if (kind === 'fragile' && level.cargo.length && !tough && !level.gravity && f.shock < 3.1) return { ...over, each: { tough: Math.max(1.8, Math.ceil(f.shock * 13.5) / 10) } }; return null;
}
const tuned = id => existsSync(`/tmp/rp-tuned/${id}.json`) ? JSON.parse(readFileSync(`/tmp/rp-tuned/${id}.json`, 'utf8')) : null;
export function choose(id, tier, raw = false) {
  const level = LEVELS[id], all = JSON.parse(readFileSync(`/tmp/rp-hunt/${id}.json`, 'utf8')).filter(f => f.r?.b.length), hold = Math.max(level.hold ?? 0, 1), par = level.par.time, inn = f => f.r.b.every((b, q) => { const g = level.goals[level.cargo[q].g ?? 0]; return b[0] > g[0] - 0.02 && b[2] < g[0] + g[2] + 0.02; });
  const cost = f => (f.wall ? 30 : 0) + (inn(f) ? 0 : 1.5) + (upright(f) ? 0 : 1) + (tier === 2 ? f.t : Math.abs(f.s - 1.15) * 3 + (f.t + 1 > par ? 5 : 0)), list = all.map(f => [cost(f), f]).sort((a, b) => a[0] - b[0]).slice(0, 150).map(a => a[1]); let last = 'nothing found';
  const best = tier === 2 && !raw && tuned(id); if (best) list.unshift({ ...best, id, tuned: true });
  for (const f of list) {
    const goals = f.goals || H.boxes(level, f.r, tier === 2 ? 0.05 : 0.15), base = { goals, fit: 1, hold }, free = proves(withTier({ ...level, limit: undefined }, tier, base), f.d, f.track); if (!free.ok) { last = free.P.join(', '); continue; } if (raw) return { over: base, p: free, f };
    const m = { ...f, shock: free.shock, tilt: free.tilt }, clock = clockFor(free.t), order = tier === 2 ? [['parts', 'steady', 'fragile', null], ['steady', 'fragile', null], ['fragile', 'steady', null], [null]][id % 4] : [['parts', 'clock'], ['clock'], ['rest', 'clock']][id % 3];
    for (const k of order) { let o = k === null ? { ...base } : k === 'clock' ? { ...base, limit: Math.max(Math.ceil(par), clock) } : k === 'rest' ? { ...base, hold: Math.max(2, hold) } : twist(level, base, m, k); if (!o) continue; if (tier === 2) o.limit = clock; if (level.limit) o.limit = Math.min(level.limit, o.limit ?? 999); const p = proves(withTier(level, tier, o), f.d, f.track); if (p.ok) return { over: o, p, f }; last = p.P.join(', '); }
  } return { why: last };
}
