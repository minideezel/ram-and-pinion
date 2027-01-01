// Several builds per level. They belong to the level, so Normal, Hard and Extreme share one list, but each remembers which build it had open.
import { store, save } from './ui.js'; import { TIER, keyOf } from './levels.js'; import * as M from './model.js';
export const MOST = 20; const empty = d => !d?.parts?.length;
export const box = p => store.slots[p.base] ||= { cur: {}, list: [] };
export function freeName(list, stem = 'Build') { const has = new Set(list.map(s => s.n)); if (stem !== 'Build' && !has.has(stem)) return stem; for (let i = stem === 'Build' ? 1 : 2; ; i++) if (!has.has(`${stem} ${i}`)) return `${stem} ${i}`; }
// A new build, opened right away. Returns null when the list is full.
export function add(p, d = M.emptyDesign(), name) { const b = box(p); if (b.list.length >= MOST) return null; const s = { n: freeName(b.list, name), d: M.clone(d) }; b.list.push(s); b.cur[p.key] = b.list.length - 1; return s; }
// The build this level (or this difficulty) has open. Hard and Extreme start with a copy of the machine from the difficulty before.
export function current(p) {
  const b = box(p); let s = b.list[b.cur[p.key]]; if (s) return s;
  const from = p.tier && [p.tier - 1, 0].map(t => b.list[b.cur[keyOf(p.id, t)]]).find(q => q && !empty(q.d)); if (from) { s = add(p, from.d, TIER[p.tier]); if (s) return s; }
  if (b.list.length) { b.cur[p.key] = b.list.length - 1; return b.list.at(-1); } return add(p);
}
export const pick = (p, i) => { box(p).cur[p.key] = i; };
export function remove(p, i) { const b = box(p); b.list.splice(i, 1); for (const k of Object.keys(b.cur)) if (b.cur[k] === i) delete b.cur[k]; else if (b.cur[k] > i) b.cur[k]--; }
// Older versions kept one build per level. Also forgets levels where nothing was ever built.
export function tidy() {
  store.slots ||= {}; for (const [k, d] of Object.entries(store.builds || {})) if (!empty(d) && !store.slots[k]?.list?.length) store.slots[k] = { cur: { [k]: 0 }, list: [{ n: 'Build 1', d }] }; delete store.builds;
  for (const [k, b] of Object.entries(store.slots)) if (!Array.isArray(b?.list) || typeof b.cur !== 'object' || b.list.every(s => empty(s?.d))) delete store.slots[k];
}
tidy();
export { save };
