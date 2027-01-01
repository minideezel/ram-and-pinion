// Sync: keeps this device and the ones with the same code alike. Everything is sealed here with the code before it leaves; the server (sync/worker.js) only stores it.
// The device works without it at any time. What was agreed last is kept in store.sync, next to the progress itself: { code, rev, h: fingerprints, at }.
import { items, clean, merge, apply, dirty, hashes } from './merge.js'; import { qr } from './qr.js'; import { store, save, hooks, esc, b64, unb64, squeeze, loosen } from './ui.js';
const here = location, near = /^(localhost|127\.0\.0\.1)$/.test(here.hostname), SERVER = near && new URLSearchParams(here.search).get('sync') || 'https://ram-and-pinion-sync.minideezel.workers.dev/', VERSION = 1, ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', LEN = 20;
const te = new TextEncoder(), fresh = () => [...crypto.getRandomValues(new Uint8Array(LEN))].map(b => ABC[b & 31]).join(''), pretty = c => c.match(/.{5}/g).join('-'), read = s => { const c = String(s).toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); return c.length === LEN && [...c].every(x => ABC.includes(x)) ? c : null; };
let kept = null; async function keys(code) { // the code itself is never sent: one half made from it names the save, the other half locks it
  if (kept?.code !== code) { const raw = await crypto.subtle.importKey('raw', te.encode(code), 'HKDF', false, ['deriveBits', 'deriveKey']), how = info => ({ name: 'HKDF', hash: 'SHA-256', salt: te.encode('ram-and-pinion sync 1'), info: te.encode(info) }); kept = { code, name: b64(new Uint8Array(await crypto.subtle.deriveBits(how('name'), raw, 256))), key: await crypto.subtle.deriveKey(how('lock'), raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) }; } return kept;
}
const fail = why => Object.assign(new Error(why), { why });
async function seal(code, text) { const iv = crypto.getRandomValues(new Uint8Array(12)), x = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, (await keys(code)).key, await squeeze(text))), all = new Uint8Array(12 + x.length); all.set(iv); all.set(x, 12); return b64(all); }
async function unseal(code, s) { let o; try { const u = unb64(s); o = await loosen(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, (await keys(code)).key, u.slice(12))), 20_000_000); } catch (e) { console.warn(e); throw fail('bad'); } if (!(o?.v <= VERSION)) throw fail('old'); return o.items; }
async function send(code, method, query = '', body) {
  let r; try { r = await fetch(SERVER + query, { method, body, headers: { Authorization: 'Bearer ' + (await keys(code)).name }, keepalive: !!body && body.length < 60_000, cache: 'no-store', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20_000) }); } catch { throw fail('offline'); }
  if (r.status === 413) throw fail('big'); if (r.status === 429 || r.status >= 500) throw fail('full'); const o = r.headers.get('Content-Type')?.includes('json') ? await r.json().catch(() => null) : null; if (![200, 204, 404, 409].includes(r.status) || ([200, 409].includes(r.status) && !o)) throw fail('full'); return { status: r.status, ...o };
}

// app: { dlg, open, toast, SHUT, ready(), held(base), settle(items that changed), badge(), describe(journey) }
export function createSync(app) {
  let state = store.sync ? 'idle' : 'off', busy = false, again = 0, timer = null, rest = 0, seen = 0, picks = {}, asked = null, later = false; const can = !!globalThis.crypto?.subtle && typeof CompressionStream === 'function', write = () => save(true);
  const set = s => { state = s; app.badge(); if (shown()) panel(); }, shown = () => app.dlg.open && app.dlg.querySelector('[data-sync=panel]');
  async function run(pull) {
    if (!store.sync) return; if (busy) { again = Math.max(again, pull ? 2 : 1); return; } if (Date.now() < rest) return; busy = true; clearTimeout(timer); timer = null; if (pull) seen = Date.now();
    try { await go(pull); } catch (e) { if (!e.why) console.error(e); if (e.why === 'full') rest = Date.now() + 600_000; if (store.sync) set(e.why || 'bad'); } finally { busy = false; if (again) { const p = again > 1; again = 0; setTimeout(() => run(p), 50); } }
  }
  async function go(pull) {
    let there = null; for (let i = 0; i < 6; i++) {
      const s = store.sync, L = items(store); if (!s) return;
      if (!there) {
        if (dirty(L, s.h)) { const h = hashes(L), r = await send(s.code, 'PUT', `?was=${s.rev}`, await seal(s.code, JSON.stringify({ v: VERSION, items: L }))); if (store.sync !== s) return; if (r.status === 404) return gone(); if (r.status === 200) { Object.assign(s, { rev: r.rev, h, at: Date.now() }); write(); set('idle'); return; } there = r; }
        else if (pull) { const r = await send(s.code, 'GET', `?have=${s.rev}`); if (store.sync !== s) return; if (r.status === 404) return gone(); if (r.status === 204) { s.at = Date.now(); write(); set('idle'); return; } there = r; } else return;
      }
      const raw = await unseal(s.code, there.data); if (store.sync !== s) return; if (!app.ready()) { set('wait'); return; } // from here to the end nothing can come in between
      const now = items(store), R = clean(raw, now); if (!R) throw fail('bad'); const m = merge(now, R, s.h, { picks, held: app.held }); if (m.asks.length) { set('ask'); if (!later) ask(m.asks[0]); return; } picks = {};
      const hit = apply(store, m.out); Object.assign(s, { rev: there.rev, h: hashes(R), at: Date.now() }); write(); there = null; if (hit.length) app.settle(hit); set('idle'); pull = false; // what was only here goes up in the next round
    }
  }
  function gone() { delete store.sync; write(); set('off'); app.toast('The online copy was deleted, so Sync is off here too. Everything on this device stays.', 6000); }

  // ---------- when ----------
  const soon = (ms = 4000) => { if (!store.sync) return; clearTimeout(timer); timer = setTimeout(() => run(false), ms); }, look = () => { if (document.visibilityState === 'visible' && Date.now() - seen > 5000) run(true); };
  hooks.saved = () => soon(); for (const e of ['focus', 'pageshow']) addEventListener(e, look); addEventListener('online', () => run(true)); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (timer) run(false); } else look(); }); setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - seen > 80_000) run(true); }, 30_000);
  const nudge = () => { if (state === 'wait') setTimeout(() => { if (state === 'wait' && app.ready()) run(true); }, 80); }; app.dlg.addEventListener('close', nudge);

  // ---------- screens ----------
  const ago = t => { const m = Math.round((Date.now() - t) / 60_000); return m < 1 ? 'just now' : m < 60 ? `${m} minute${m === 1 ? '' : 's'} ago` : m < 1440 ? `${Math.round(m / 60)} hour${m < 90 ? '' : 's'} ago` : `on ${new Date(t).toLocaleDateString()}`; };
  const SAY = { offline: 'No connection. The game keeps working and syncs later.', full: 'The sync service is not answering. It tries again in a few minutes.', wait: 'There is something newer. It comes in as soon as you are done here.', ask: 'Your two journeys do not match. Choose which one to keep.', old: 'Your other device has a newer version of the game. Reload the game here.', bad: 'The online copy could not be read.', big: 'Your progress has become too big to sync. Delete some builds.' };
  const told = () => SAY[state] || (store.sync?.at ? `Up to date, checked ${ago(store.sync.at)}.` : 'Connecting.'), link = c => `${here.origin}${here.pathname}#sync.${c}`;
  function panel(msg = '') {
    if (!can) { app.open(`${app.SHUT}<div data-sync="panel"><h2>Sync</h2><p>This browser is too old for it.</p></div>`); return; } const s = store.sync, old = app.dlg.querySelector('[data-code]')?.value || '';
    if (!s) { app.open(`${app.SHUT}<div data-sync="panel"><h2>Sync your devices</h2><p>Your stars, builds, own levels and The Long Haul stay the same on your phone and your computer. No account needed.</p><div class="acts"><button class="big" data-y="begin">Start here</button></div><h3>Already started on another device?</h3><p>Scan the code it shows, or type it in.</p><div class="codein"><input data-code aria-label="Sync code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE-12345-FGHJK-67890" value="${esc(old)}"><button data-y="join">Connect</button></div><p class="warn" role="status">${esc(msg)}</p></div>`); return; }
    app.open(`${app.SHUT}<div data-sync="panel" class="syncon"><div class="qrbox">${qr(link(s.code))}</div><div><h2>Sync is on</h2><p role="status">${esc(msg || told())}</p>${state === 'ask' ? '<div class="acts"><button class="big" data-y="choose">Choose</button></div>' : ''}<p>Scan this with your other device, or open the game there, tap Sync devices and type this code:</p><p class="code">${pretty(s.code)}</p><p>Whoever has the code can see and change your progress. Use it on your own devices only.</p></div></div><div class="acts"><button data-y="wipe">Delete online copy</button><button data-y="stop">Turn off here</button><button data-y="now" class="big">Sync now</button></div>`);
  }
  function ask({ k, here: a, there: b }) { asked = k; const same = a.kind === 'trip' ? 'chapter' : 'journey'; app.open(`<div data-sync><h2>Two different journeys</h2><p>You played your ${same} on both devices, and they cannot be put together. Which one do you want to keep? The other one is gone then.</p><div class="list"><button data-y="here"><b>The one on this device</b><small>${esc(app.describe(a))}</small></button><button data-y="there"><b>The one from your other device</b><small>${esc(app.describe(b))}</small></button></div></div>`); }
  async function join(text, at = panel) { // at: where to say what went wrong
    const code = read(text); if (!code) { at('A code has 20 letters and numbers.'); return; } if (code === store.sync?.code) { app.toast('This device already uses this code.'); return; }
    let r; try { r = await send(code, 'GET', '?have=0'); } catch (e) { at(SAY[e.why] || SAY.full); return; } if (r.status !== 200) { at('Nothing is saved under this code. Check it for typing mistakes.'); return; }
    store.sync = { code, rev: 0, h: {}, at: 0 }; rest = 0; later = false; picks = {}; write(); state = 'idle'; if (app.dlg.open) app.dlg.close(); app.badge(); await run(true); if (state === 'idle') app.toast('Connected. Both devices now have the same progress.', 4000);
  }
  const act = {
    async begin(b) { b.disabled = true; const code = fresh(), L = items(store), h = hashes(L); try { const r = await send(code, 'PUT', '?was=0', await seal(code, JSON.stringify({ v: VERSION, items: L }))); if (r.status !== 200) throw fail('full'); store.sync = { code, rev: r.rev, h, at: Date.now() }; write(); set('idle'); if (!shown()) panel(); } catch (e) { panel(SAY[e.why] || SAY.full); } },
    join: () => join(app.dlg.querySelector('[data-code]').value), offered: b => { b.disabled = true; join(b.dataset.c, m => app.open(`<div data-sync><h2>That did not work</h2><p>${esc(m)}</p><div class="acts"><button class="big" data-d="close">Close</button></div></div>`)); },
    async now(b) { b.disabled = true; rest = 0; later = false; await run(true); if (shown() && !asked) panel(); }, choose() { later = false; run(true); }, stop() { delete store.sync; write(); set('off'); app.dlg.close(); app.toast('Sync is off on this device. Everything stays as it is.', 4000); },
    async wipe(b) { if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Really delete?'; return; } b.disabled = true; try { await send(store.sync.code, 'DELETE'); delete store.sync; write(); set('off'); app.dlg.close(); app.toast('The online copy is deleted and Sync is off. Everything on this device stays.', 5000); } catch (e) { panel(SAY[e.why] || SAY.full); } },
    here: () => pick('here'), there: () => pick('there'),
  }, pick = w => { picks[asked] = w; asked = null; app.dlg.close(); run(true); };
  app.dlg.addEventListener('click', e => { const b = e.target.closest('[data-y]'); if (b && !b.disabled) act[b.dataset.y](b); }); app.dlg.addEventListener('keydown', e => { if (e.target.matches('[data-code]')) { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); act.join(); } } }); app.dlg.addEventListener('close', () => { if (asked && !app.dlg.open) { asked = null; later = true; } });
  return { panel, nudge, start() { if (store.sync && can) run(true); }, get on() { return !!store.sync; }, get state() { return state; }, get trouble() { return !!SAY[state] && state !== 'offline' && state !== 'wait'; }, run,
    offer(text) { const code = read(text); if (!code || !can) { app.toast('That sync link is damaged.'); return; } if (code === store.sync?.code) { app.toast('This device already uses this code.'); return; } app.open(`<div data-sync><h2>Sync with this device?</h2><p>Stars, builds and levels from both devices are put together and stay the same from now on. Only do this if the code comes from your own device.${store.sync ? ' This device then stops using the code it has now.' : ''}</p><div class="acts"><button data-d="close">Not now</button><button class="big" data-y="offered" data-c="${code}">Sync</button></div></div>`); } };
}
