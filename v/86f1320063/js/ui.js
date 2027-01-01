// Small pieces shared by the screens: icons, saved progress, share links.
import { roomFor } from './slider.js';
const I = (s, extra = '') => `<svg class="i" viewBox="-13 -13 26 26" aria-hidden="true" ${extra}><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${s}</g></svg>`;
export const ICON = {
  pose: I('<path d="M-7 1V-6a2 2 0 0 1 4 0V-9a2 2 0 0 1 4 0V-7a2 2 0 0 1 4 0V-4a2 2 0 0 1 4 0V4q0 7-7 7h-2q-4 0-7-5l-3-4q0-3 3-2z"/>'),
  plate: I('<path d="M-10 -5H4L10 -9V8H-10Z"/><path d="M4 -8.5L7.5 -5L4 -1.5L.5 -5Z" fill="currentColor"/>'),
  wheel: I('<circle r="9.5" stroke-width="2.6"/><circle r="2" fill="currentColor"/>'),
  pin: I('<circle r="4.6"/><path d="M-11 7L-4 3M11 7L4 3" stroke-width="2.4"/><circle r="1" fill="currentColor"/>'),
  weld: I('<path d="M-11 0H11M0 -11V11" stroke-width="2.4"/><rect x="-4" y="-4" width="8" height="8" rx="1.5" fill="currentColor"/>'),
  motor: I('<path d="M-7 -4A8 8 0 1 1 -4 7" stroke-width="2.4"/><path d="M-10.5 -4.5H-3.5L-7 1Z" fill="currentColor"/><circle r="1.6" fill="currentColor"/>'),
  cylinder: I('<g transform="rotate(-32)"><rect x="-12" y="-4.5" width="14" height="9" rx="1.5"/><path d="M2 0H12" stroke-width="2.6"/></g>'),
  magnet: I('<path d="M-9 9V-1a9 9 0 0 1 18 0V9H4V-1a4 4 0 0 0 -8 0V9Z"/><path d="M-9 4H-4V9H-9ZM4 4H9V9H4Z" fill="currentColor"/>'),
  undo: I('<path d="M-6 -2H3A5 5 0 0 1 3 8H-2M-2 -6.5L-6.5 -2L-2 2.5"/>'), redo: I('<g transform="scale(-1 1)"><path d="M-6 -2H3A5 5 0 0 1 3 8H-2M-2 -6.5L-6.5 -2L-2 2.5"/></g>'),
  play: I('<path d="M-6 -9L9 0L-6 9Z" fill="currentColor"/>'), back: I('<path d="M3 -7L-4 0L3 7" stroke-width="2.4"/>'), more: I('<g fill="currentColor"><circle cx="-7" r="1.3"/><circle r="1.3"/><circle cx="7" r="1.3"/></g>'), lock: I('<path d="M-5 -2V-5a5 5 0 0 1 10 0V-2"/><rect x="-8" y="-2" width="16" height="12" rx="2.5" fill="currentColor"/>'), pen: I('<path d="M-9 9L-7 2L5 -10L10 -5L-2 7Z"/>'), bin: I('<path d="M-9 -6H9M-3 -6V-9H3V-6M-7 -6L-6 9H6L7 -6M-2 -2V5M2 -2V5"/>'), copy: I('<rect x="-9" y="-4" width="12" height="13" rx="2"/><path d="M-4 -4V-9H9V5H3"/>'),
  ground: I('<path d="M-12 2H-5L0 -6L5 4H12"/><path d="M-12 9H12" stroke-dasharray="3 4"/>'), block: I('<rect x="-10" y="-5" width="20" height="11" rx="1"/><path d="M-6 6L0 -5M1 6L7 -5"/>'), cargo: I('<rect x="-8" y="-7" width="16" height="15" rx="1.5"/><path d="M-8 -7L8 8M8 -7L-8 8"/>'), loose: I('<path d="M-10 7L-11 1L-6 -3L-1 0L0 7Z"/><circle cx="6" cy="3" r="4.5"/><circle cx="1" cy="-7" r="3.5"/>'), flag: I('<path d="M-8 -9H8M-8 9H8M-8 -9V9M8 -9V9" stroke-dasharray="4 4"/><path d="M0 -4V4M-4 1L0 5L4 1"/>'), bolt: I('<circle r="8"/><circle r="2.5" fill="currentColor"/>'), moving: I('<path d="M-10 6H10M0 2V-10M-4 -6L0 -10L4 -6"/><path d="M-10 10H10" stroke-dasharray="3 3"/>'),
  hop: I('<path d="M-8 -8L1 0L-8 8Z" fill="currentColor"/><path d="M7 -8V8" stroke-width="2.8"/>'),
  again: I('<path d="M7 -6A9 9 0 1 0 9 2M8 -11V-5.5H2.5"/>'),
};
export const star = on => `<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0 -10L2.9 -3.6L9.8 -2.9L4.6 1.7L6.1 8.5L0 5L-6.1 8.5L-4.6 1.7L-9.8 -2.9L-2.9 -3.6Z" fill="${on ? '#F3BA2F' : 'none'}" stroke="${on ? '#A07409' : '#8CA594'}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- saved on this device ----------
const KEY = 'ram-and-pinion';
export const store = (() => { let s = {}; try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* first visit or storage blocked */ } return { stars: {}, best: {}, slots: {}, mine: {}, friends: {}, ...s }; })();
export const hooks = { saved() {} }; // Sync listens here
export const save = quiet => { try { localStorage.setItem(KEY, JSON.stringify(store)); if (quiet !== true) hooks.saved(); return true; } catch { return false; } };

// ---------- share links ---------- the whole machine travels inside the link, compressed
export const b64 = u => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const LIMIT = 200_000; // a link can claim to unpack to anything, so stop early
export const squeeze = async text => new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()), pack = async text => b64(await squeeze(text)), unpack = async (s, limit) => loosen(unb64(s), limit);
export async function loosen(bytes, limit = LIMIT) {
  const rd = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > limit) { rd.cancel(); throw new Error('too big'); } parts.push(value); }
  return JSON.parse(await new Blob(parts).text());
}
// Progress brought along from the game's old address, in the form it had there. Only fills gaps: nothing saved here is replaced. Returns whether anything was new.
export function takeOver(x, levels, readable) {
  const before = JSON.stringify(store), num = n => typeof n === 'number' && Number.isFinite(n) && n >= 0; for (const i of levels) {
    const s = x?.stars?.[i], b = x?.best?.[i], d = x?.builds?.[i]; if (Array.isArray(s)) store.stars[i] = [0, 1, 2].map(k => !!s[k] || !!store.stars[i]?.[k]);
    if (num(b?.parts) && num(b?.time)) { const o = store.best[i] || b; store.best[i] = { parts: Math.min(o.parts, b.parts), time: Math.min(o.time, b.time) }; } if (d && !store.slots[i]?.list?.some(q => q.d.parts.length)) { const m = readable(d); if (m?.parts.length) store.slots[i] = { cur: { [i]: 0 }, list: [{ n: 'Build 1', d: m }] }; }
  }
  if (!store.last && levels.includes(x?.last)) store.last = x.last; return JSON.stringify(store) !== before && save();
}

// ---------- pieces of the settings panel ----------
export const segs = (k, opts, on, name) => `<div class="seg" role="group" aria-label="${name}">${opts.map(([v, s]) => `<button data-set="${k}" data-v="${v}" class="${v === on ? 'on' : ''}" aria-pressed="${v === on}">${s}</button>`).join('')}</div>`;
export const slide = (k, name, v, min, max, step, show, first) => `<div class="s"><span>${name}</span><b>${show(v)}</b><div class="sl"><button data-by="-1" aria-label="${name}: less">−</button><div class="run"><input type="range" aria-label="${name}" data-num="${k}"${first < max ? ` data-first="${first}" data-full="${max}"` : ''} min="${min}" max="${first < max ? +roomFor(v, min, first, max).toFixed(3) : max}" step="${step}" value="${v}"></div><button data-by="1" aria-label="${name}: more">+</button></div></div>`; // first: where a long range ends at first, see slider.js
export const head = (n, x = '') => `<h3>${n}<span>${x}</span><button data-x aria-label="Close settings">×</button></h3>`, row = (...b) => `<div class="row">${b.map(([a, n, c]) => `<button data-do="${a}" class="${c || ''}">${n}</button>`).join('')}</div>`;
