// Sync, the part that thinks: takes what is saved apart into items, puts two devices together, and writes the result back. No network and no screens in here.
// An item is one star record, one build, one own level, one journey. For each the device remembers the fingerprint it had when both sides last agreed (base). So it knows which side changed, and a missing item is one somebody deleted.
import * as M from './model.js'; import { readCustom } from './custom.js'; import * as J from './haul/journey.js'; import { CHAPTERS, roadOf } from './haul/chapters.js';
const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) : x);
export function hash(v) { if (v === undefined) return ''; const s = canon(v); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return ((b >>> 0).toString(36) + (a >>> 0).toString(36)); }
export const hashes = o => Object.fromEntries(Object.entries(o).filter(([k]) => !soft(k)).map(([k, v]) => [k, hash(v)]));
const cut = k => { const i = k.indexOf(':'); return [k.slice(0, i), k.slice(i + 1)]; }, soft = k => k.startsWith('cur:') || k === 'last:'; // soft: which build and which level was open last. Travels along, but is no reason to sync
const has = d => !!d?.parts?.length, plain = o => JSON.parse(JSON.stringify(o));

// ---------- what is saved -> items ----------
export function items(store) {
  const o = {}; for (const [k, v] of Object.entries(store.stars)) if (v?.some(Boolean)) o['star:' + k] = v.map(Boolean); for (const [k, v] of Object.entries(store.best)) if (v) o['best:' + k] = { parts: v.parts, time: v.time };
  for (const [base, b] of Object.entries(store.slots)) {
    const ids = new Set(b.list.map(s => s.id)); for (const s of b.list) { if (!s.id && has(s.d)) { let id = hash([base, s.n, s.d]); while (ids.has(id)) id += 'x'; ids.add(id); s.id = id; } if (s.id && has(s.d)) o[`slot:${base}:${s.id}`] = { n: s.n, d: s.d, ...(s.won && { won: s.won }) }; }
    const cur = Object.fromEntries(Object.entries(b.cur).map(([k, i]) => [k, has(b.list[i]?.d) && b.list[i].id]).filter(e => e[1])); if (Object.keys(cur).length) o['cur:' + base] = cur;
  }
  for (const [kind, name] of [['mine', 'own'], ['friends', 'friend']]) for (const [ref, r] of Object.entries(store[kind])) o[`${name}:${ref}`] = { d: r.d, at: r.at, ...(r.by && { by: r.by }) };
  for (const k of ['main', 'trip']) if (store.haul?.[k]) o['haul:' + k] = store.haul[k]; for (const [k, v] of Object.entries(store.haul?.best || {})) if (v) o['score:' + k] = v; if (store.last) o['last:'] = store.last; return o;
}
// ---------- items from outside ---------- whatever cannot be used counts as "nothing new", never as "deleted"
const num = n => typeof n === 'number' && Number.isFinite(n) && n >= 0, word = (s, n) => typeof s === 'string' && s.length > 0 && s.length <= n, KEY = /^[\w-]{1,24}$/;
const READ = {
  star: v => Array.isArray(v) && v.length <= 3 ? v.map(Boolean) : null, best: v => num(v?.parts) && num(v?.time) ? { parts: v.parts, time: v.time } : null, score: v => num(v) ? v : null, last: v => word(v, 24) ? v : null,
  slot: v => { const d = v && word(v.n, 60) && M.readDesign(v.d); return has(d) ? { n: v.n, d, ...(num(v.won) && v.won && { won: v.won }) } : null; }, cur: v => v && typeof v === 'object' && Object.entries(v).every(([k, i]) => KEY.test(k) && word(i, 40)) ? v : null,
  own: v => v && num(v.at) && readCustom(v.d) ? { d: v.d, at: v.at, ...(num(v.by) && v.by && { by: v.by }) } : null, friend: v => READ.own(v), haul: v => { const j = v && J.read(plain(v), CHAPTERS.length); return j && j.spot < roadOf(j.ch).marks.length ? j : null; },
};
export function clean(R, L) { const o = {}; if (!R || typeof R !== 'object') return null; for (const [k, v] of Object.entries(R)) { const [kind, x] = cut(k), good = Object.hasOwn(READ, kind) && x.split(':').every(p => p === '' && kind === 'last' || /^\w[\w-]{0,40}$/.test(p) && p !== '__proto__') && (kind !== 'slot' || x.split(':').length === 2); let u = null; if (good) try { u = READ[kind](v); } catch { /* unusable */ } if (u != null) o[k] = hash(u) === hash(L[k]) ? L[k] : u; else if (k in L) o[k] = L[k]; } return o; }

// ---------- two devices ---------- L here, R there, base: fingerprints both had before. picks: { 'haul:main': 'here' | 'there' }, what the player answered. held(base): is this level open right now?
export function merge(L, R, base, { picks = {}, held = () => false } = {}) {
  const out = {}, asks = []; for (const k of new Set([...Object.keys(R), ...Object.keys(L)])) {
    const l = L[k], r = R[k], [kind, x] = cut(k); let v; if (soft(k)) v = l === undefined || (r !== undefined && !held(x)) ? r : l; else { const a = hash(l), b = hash(r), was = base[k] || ''; v = a === b || b === was ? l : a === was ? r : l === undefined ? r : r === undefined ? l : both(kind, x, l, r, k); } if (v !== undefined) out[k] = v;
  }
  function both(kind, x, l, r, k) { // changed on both sides
    if (kind === 'star') return [0, 1, 2].slice(0, Math.max(l.length, r.length)).map(i => !!l[i] || !!r[i]); if (kind === 'best') return { parts: Math.min(l.parts, r.parts), time: Math.min(l.time, r.time) }; if (kind === 'score') return Math.max(l, r); if (kind === 'friend') return l;
    if (kind === 'haul') { if (picks[k] === 'there') return r; if (picks[k] !== 'here') asks.push({ k, here: l, there: r }); return l; }
    if (kind === 'slot') { const won = Math.max(l.won || 0, r.won || 0); if (hash(l.d) === hash(r.d)) return { n: r.n, d: l.d, ...(won && { won }) }; out[`slot:${x.split(':')[0]}:${hash([k, r])}`] = r; return l; }
    if (hash(l.d) === hash(r.d)) return { d: l.d, at: Math.max(l.at, r.at), ...((l.by || r.by) && { by: Math.min(l.by || 1e9, r.by || 1e9) }) }; out['own:' + hash([k, r]).slice(0, 10)] = { ...r, d: { ...r.d, n: `${r.d.n.slice(0, 34)} (2)` } }; return l;
  }
  const names = {}; for (const k of Object.keys(out).filter(k => k.startsWith('slot:')).sort((a, b) => (b in L) - (a in L) || (a < b ? -1 : 1))) { const seen = names[k.split(':')[1]] ||= new Set(); let n = out[k].n; for (let i = 2; seen.has(n); i++) n = `${out[k].n.slice(0, 26)} (${i})`; if (n !== out[k].n) out[k] = { ...out[k], n }; seen.add(n); } // two builds of one level never have the same name
  return { out, asks, news: differ(out, R) };
}
export const differ = (a, b) => Object.keys({ ...a, ...b }).some(k => !soft(k) && hash(a[k]) !== hash(b[k])), dirty = (L, base) => { const h = hashes(L); return Object.keys({ ...h, ...base }).some(k => h[k] !== base[k]); };

// ---------- items -> what is saved ---------- builds that stay keep their object, because the editor holds on to it. Returns the items that changed.
export function apply(store, next) {
  const now = items(store), hit = []; for (const k of Object.keys({ ...now, ...next }).sort((a, b) => a.startsWith('cur:') - b.startsWith('cur:'))) {
    const v = next[k], [kind, x] = cut(k); if (hash(now[k]) === hash(v)) continue; hit.push(k); const put = (o, key) => { if (v === undefined) delete o[key]; else o[key] = v; };
    if (kind === 'star') put(store.stars, x); else if (kind === 'best') put(store.best, x); else if (kind === 'own') put(store.mine, x); else if (kind === 'friend') put(store.friends, x); else if (kind === 'last') put(store, 'last'); else if (kind === 'haul') put(store.haul ||= { best: {} }, x); else if (kind === 'score') put((store.haul ||= { best: {} }).best ||= {}, x);
    else if (kind === 'cur') { const b = store.slots[x]; if (b) for (const [key, id] of Object.entries(v || {})) { const i = b.list.findIndex(s => s.id === id); if (i >= 0) b.cur[key] = i; } }
    else if (kind === 'slot') {
      const [base, id] = x.split(':'), b = store.slots[base] ||= { cur: {}, list: [] }, i = b.list.findIndex(s => s.id === id);
      if (v === undefined) { if (i >= 0) { b.list.splice(i, 1); for (const c of Object.keys(b.cur)) if (b.cur[c] === i) delete b.cur[c]; else if (b.cur[c] > i) b.cur[c]--; } if (!b.list.length) delete store.slots[base]; } else { const s = b.list[i] || (b.list.push({ id }), b.list.at(-1)); s.n = v.n; s.d = v.d; if (v.won) s.won = v.won; else delete s.won; }
    }
  } return hit;
}
