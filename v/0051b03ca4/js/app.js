// Screens and wiring: level map, building, playing, making levels.
import Factory from '../vendor/box2d.js';
import { createSim, HZ, WHY } from './sim.js'; import * as M from './model.js'; import { View, draw } from './render.js'; import { Editor } from './editor.js';
import { LEVELS, TIER, keyOf, parseKey, levelOf } from './levels.js'; import { WORLDS } from './catalog.js'; import { player } from './track.js'; import { ICON, star, esc, store, save, pack, unpack, takeOver, segs, slide, head, row } from './ui.js'; import * as Saves from './saves.js'; import { Maker } from './maker.js'; import { compile, readCustom, problems, starter, fromLevel } from './custom.js'; import { thumb } from './thumb.js'; import { createHaul } from './haul/screens.js'; import { createSync } from './sync.js'; import { sliders } from './slider.js';
const $ = s => document.querySelector(s), app = $('#game'), cv = $('#cv'), view = new View(cv), dlg = $('#dlg'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const MAC = /Mac|iP/.test(navigator.platform), CMD = MAC ? '⌘' : 'Ctrl+';
const TOOLS = ['pose', 'plate', 'wheel', 'pin', 'weld', 'motor', 'cylinder', 'magnet'], KIND = { plate: 'plate', wheel: 'wheel', motor: 'motor', cylinder: 'cyl', magnet: 'magnet' }, cap = s => s[0].toUpperCase() + s.slice(1);
const info = id => id ? WORLDS[Math.floor((id - 1) / 10)].levels[(id - 1) % 10] : ['Workshop', 'Build anything. No goal, no limits.', ''];
const built = Object.keys(LEVELS).map(Number).filter(Boolean).sort((a, b) => a - b), nextOf = id => built.find(i => i > id);
let B, mode = 'map', here = null, slot = null, id = 0, level = LEVELS[0], sim = null, dirty = true, wide = false, moved = false, glide = null, flash = null, flashT = 0, ended = false, acc = 0, lastT = 0, demo = null, steps = 0, free = false; // free: the level is beaten and the player drives on for fun
const poke = () => { dirty = true; }, machine = () => demo ? demo.d : ed.d, done = key => !!store.stars[key]?.[0], open4 = (id, tier) => !tier || done(keyOf(id, tier - 1)); // open4: Hard opens after Normal, Extreme after Hard
// Everything the screens need to know about one level. Keys: 12, 12h, 12x, my-<ref> (made here), fr-<ref> (from somebody's link).
function place(key) {
  if (key === 'road' || key === 'trip') return haul.place(key); // the garage on the Long Haul
  const own = /^(my|fr)-([a-z0-9]+)$/.exec(key); if (own) { const kind = own[1] === 'my' ? 'mine' : 'friends', rec = Object.hasOwn(store[kind], own[2]) && store[kind][own[2]], d = rec && readCustom(rec.d); return d ? { key, base: key, id: null, tier: 0, kind, ref: own[2], rec, d, level: compile(d), name: d.n, job: d.j || 'Bring everything into the delivery zone.' } : null; }
  const p = parseKey(String(key)), l = p && levelOf(...p); return l ? { key: keyOf(...p), base: String(p[0]), id: p[0], tier: p[1], kind: p[0] ? 'level' : 'shop', level: l, name: info(p[0])[0], job: info(p[0])[1] } : null;
}
// ---------- the machine that beats each level ---------- fetched when somebody asks for it, ten levels at a time
const solved = {}; async function example(key) { if (!solved[key]) { const f = await fetch(new URL(`../solved/w${Math.ceil(parseInt(key) / 10)}.json`, import.meta.url)); if (!f.ok) throw new Error(f.status); Object.assign(solved, await f.json()); } return solved[key]; }
const orToast = f => async () => { try { await f(await example(here.key)); } catch (e) { console.warn(e); toast('The example did not load. Check the connection.'); } };

let toastT; function toast(s, ms = 2600) { const t = $('#toast'); t.textContent = s; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); }
const keep4 = () => { if (!save() && !store.warned) { store.warned = true; toast('This browser is not saving your progress.'); } };
const ed = new Editor(view, { toast, select() { panel(); poke(); }, change() { slot.d = JSON.parse(ed.last); delete slot.won; keep4(); bar(); panel(); note(false); poke(); } });
for (const r of Object.values(store.mine)) if (!readCustom(r.d) && Array.isArray(r.d?.line)) for (let i = r.d.line.length - 1; i >= 0; i--) { const d = { ...r.d, line: r.d.line.filter((_, k) => k !== i) }; if (readCustom(d)) { r.d = d; break; } } // a tap could once leave ground that crossed itself, and the level was gone from the list
const mk = new Maker(view, { toast, select() { panel(); poke(); }, change() { const r = store.mine[made]; r.d = JSON.parse(mk.last); delete r.by; r.at = Date.now(); here = null; level = mk.level(); keep4(); poke(); if (mk.typing) { setTimeout(() => { if (mode === 'make') bar(); }, 600); return; } bar(); panel(); } }); let made = null; // made: the level being edited
const hand = () => mode === 'make' ? mk : ed;
const haul = createHaul({ ed, view, store, keep: () => keep4(), $, SHUT: '<button class="shut" data-d="close" aria-label="Close">×</button>', open: h => open(h), toast, nav: (...a) => nav(...a), back: s => back(s), bar: () => bar(), panel: () => panel(), poke, look: (...a) => look(...a), get act() { return act; }, get B() { return B; }, get mode() { return mode; }, get here() { return here; }, get moved() { return moved; }, set moved(v) { moved = v; },
  swap(l) { here.level = level = ed.level = l; ed.check(); poke(); }, watch(x) { solved[here.key] = x; nav({ s: 'play', key: here.key, watch: 1 }); } }); ed.on.crate = haul.crate;
dlg.addEventListener('pointerdown', () => { mine = true; }, true); dlg.addEventListener('click', e => { if (e.detail && !mine) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);

// ---------- the same on every device ---------- something newer may come in on the lists and while building, never during a drive or with a finger down
let down = false; for (const [e, v] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) addEventListener(e, () => { down = v; }, true);
const syncName = () => sync.trouble ? 'Sync: look here' : sync.on ? 'Sync is on' : 'Sync devices';
const sync = createSync({ dlg, open: h => open(h), toast, SHUT: '<button class="shut" data-d="close" aria-label="Close">×</button>', ready: () => !down && ['map', 'haul', 'build'].includes(mode) && (!dlg.open || !!dlg.querySelector('[data-sync=panel]')), held: base => mode === 'build' && here?.base === base, badge() { const b = $('[data-syncing]'); if (b) b.textContent = syncName(); }, describe: j => haul.describe(j),
  settle(hit) {
    const list = $('#map'), y = list.scrollTop; haul.refresh(hit); if (hit.some(k => k.startsWith('own:'))) made = null; if (mode === 'map') { here = null; map(); list.scrollTop = y; return; } if (mode === 'haul') { here = null; haul.screen(); list.scrollTop = y; return; }
    if (isRoad()) { if (hit.some(k => k === (here.key === 'trip' ? 'haul:trip' : 'haul:main'))) { show({ s: 'build', key: here.key }); toast('Your journey went on from your other device.'); } return; }
    const list4 = store.slots[here.base]?.list, i = list4 ? list4.indexOf(slot) : -1; if (i >= 0 && !hit.includes(`slot:${here.base}:${slot.id}`) && place(here.key)) { Saves.pick(here, i); bar(); return; } const key = here.key; here = null; show({ s: 'build', key }); toast('This machine came from your other device.'); // the open build changed over there, or is gone
  } });

// ---------- moving between screens ---------- Android's back button walks play -> build -> map
const isRoad = () => here?.kind === 'road', url = s => s.s === 'map' ? '#' : s.s === 'haul' ? '#haul' : s.s === 'make' ? `#edit-${s.ref}` : `#${s.key}`, same = (a, b) => a?.s === b.s && (!b.key || a.key === b.key) && (!b.ref || a.ref === b.ref);
function nav(s, replace) { const d = (history.state?.d ?? 0) + (replace ? 0 : 1); history[replace ? 'replaceState' : 'pushState']({ ...s, d }, '', url(s)); show(s); }
let target = null; const back = to => { if (history.state?.d > 0) { target = to; history.back(); } else nav(to, true); }; // one step back, and if that is some other screen it is replaced with the one asked for
addEventListener('popstate', e => { if (dlg.open) dlg.close(); const to = target, s = e.state; target = null; if (to && !same(s, to)) nav(to, true); else if (s) show(s); else fromHash(); });
async function fromHash() {
  const h = location.hash.slice(1), old = h.match(/^from\.([\w-]+)$/), lv = h.match(/^L\.([\w-]+)$/), ed4 = h.match(/^edit-([a-z0-9]+)$/); nav({ s: 'map' }, true);
  if (old) { try { if (takeOver(await unpack(old[1], 5_000_000), Object.keys(LEVELS).map(Number), M.readDesign)) { if (mode === 'map') map(); toast('Your stars and machines came along.', 4000); } } catch (e) { console.warn(e); toast('Your earlier progress could not be read.'); } return; }
  if (lv) { try { const x = await unpack(lv[1]), d = readCustom(x.l); if (!d) throw new Error('bad level'); const key = adopt(d, x.by); if (!key) return; nav({ s: 'build', key }); const m = x.d && M.readDesign(x.d); if (m) into(m, 'Shared', 'Shared level and machine opened. Press Play.'); } catch (e) { console.warn(e); toast('That link is damaged, so the level could not be opened.', 4000); } return; }
  if (/^sync\./.test(h)) { sync.offer(h.slice(5)); return; }
  if (ed4) { if (place('my-' + ed4[1])) nav({ s: 'make', ref: ed4[1] }); return; }
  if (h === 'haul' || h === 'road' || h === 'trip') { nav({ s: 'haul' }); if (h !== 'haul' && place(h)) nav({ s: 'build', key: h }); return; }
  const m = h.match(/^([a-z0-9]+(?:-[a-z0-9]+)?)(?:\.([\w-]+))?$/); let p = m && place(m[1]); if (!p) return; let shut = ''; while (p.tier && !open4(p.id, p.tier)) { shut ||= `Beat ${TIER[p.tier - 1]} first to open ${TIER[p.tier]}.`; p = place(keyOf(p.id, p.tier - 1)); }
  nav({ s: 'build', key: p.key }); if (shut) toast(shut, 4000); if (m[2]) { try { const d = M.readDesign(await unpack(m[2])); if (!d) throw new Error('bad'); into(d, 'Shared', shut || 'Shared machine opened. Press Play.'); } catch { toast('That link is damaged, so the machine could not be opened.'); } }
}
// A machine from outside becomes a build of its own, so nothing that was here is lost.
function into(d, name, say) { const spare = !slot.d.parts.length && slot, s = spare ? Object.assign(spare, { n: Saves.freeName(Saves.box(here).list.filter(q => q !== spare), name), d: M.clone(d) }) : Saves.add(here, d, name); if (!s) { toast(`${Saves.MOST} builds is the most a level can keep. Delete one first.`, 4000); return; } openSlot(s); save(); look(false, false); toast(say); }
function openSlot(s) { slot = s; ed.load(level, M.readDesign(s.d) || M.emptyDesign()); if (mode === 'build') { bar(); rail(); panel(); poke(); } }
const refOf = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (const c of s) { const k = c.charCodeAt(0); a = Math.imul(a ^ k, 2654435761); b = Math.imul(b ^ k, 1597334677); } return ((a >>> 0) * 2097152 + (b >>> 11)).toString(36); };
function adopt(d, by) { // a level from a link -> its key
  const s = JSON.stringify(d), mine = Object.keys(store.mine).find(r => JSON.stringify(readCustom(store.mine[r].d)) === s); if (mine) return 'my-' + mine; const ref = refOf(s);
  if (!store.friends[ref]) { if (Object.keys(store.friends).length >= 60) { toast('You have 60 levels from friends. Delete some first.', 4000); return null; } store.friends[ref] = { d, by: typeof by === 'number' && by > 0 && by < 1e4 ? by : 0, at: Date.now() }; save(); } return 'fr-' + ref;
}
function show(s) {
  stop(); free = false; demo = s.watch ? solved[s.key] : null; if (s.watch && !demo) { nav({ s: 'build', key: s.key }, true); return; } if (s.s === 'make' && !place('my-' + s.ref) || (s.key && !place(s.key))) { nav({ s: s.key === 'road' || s.key === 'trip' ? 'haul' : 'map' }, true); return; }
  mode = s.s; for (const [c, on] of [['watch', demo], ['play', mode === 'play'], ['make', mode === 'make']]) app.classList.toggle(c, !!on); $('#toast').classList.remove('show'); $('#map').hidden = mode !== 'map' && mode !== 'haul'; app.hidden = !$('#map').hidden; clearTimeout(tourT);
  sync.nudge(); if (mode === 'map') { map(); return; } if (mode === 'haul') { haul.screen(); return; }
  if (mode === 'make') { if (made !== s.ref || !mk.d) { made = s.ref; mk.load(readCustom(store.mine[made].d)); } level = mk.level(); view.resize(); bar(); rail(); levers(); note(false); look(true, false); panel(); poke(); return; }
  if (here?.key === s.key && isRoad() && !haul.stale(here)) { here = place(s.key); ed.level = here.level; ed.check(); }
  if (here?.key !== s.key || !ed.level || (isRoad() && haul.stale(here))) { here = place(s.key); id = here.id; level = here.level; if (id && store.last !== here.key) { store.last = here.key; save(); } openSlot(isRoad() ? here.j : Saves.current(here)); }
  level = here.level; view.resize(); bar(); rail(); levers(); if (mode === 'play') { note(false); start(); } else if (isRoad()) { note(false); look(false, false); haul.enter(); } else { const first = !ed.d.parts.length || (here.tier && !store.seen?.[here.key]); if (here.tier) (store.seen ||= {})[here.key] = 1; look(first, false); if (first && level.zone) tourT = setTimeout(() => { if (mode === 'build' && !moved) look(false, true); }, 1100); note(first); }
  panel(); poke();
}
let tourT;

// ---------- camera ----------
const topsOf = l => [...(M.zonesOf(l) || []).map(z => z[1] + z[3]), ...l.goals.map(g => g[1] + g[3]), ...l.cargo.map(c => c.y + 0.7), ...(l.props || []).map(p => p.y + (p.r || Math.max(p.w || 0, p.h || 0) / 2 || 1)), ...(l.win || []).filter(w => w.at).map(w => w.at[1] + 0.4), ...(l.buttons || []).map(b => b.at[1] + b.at[3]), ...(l.movers || []).flatMap(m => (m.pts || []).map(q => q[1] + (m.at?.[1] || 0))), ...l.solids.flatMap(q => q.pts.map(a => a[1]))].filter(y => y < l.view[3]); // everything worth seeing
function look(all, smooth) {
  if (haul.run) { moved = false; poke(); return; } // on the road the camera follows the machine
  wide = all; moved = false; const was = [view.x, view.y, view.z], small = view.w < 640, play = mode === 'play';
  let box = level.view; if (!all && level.zone && mode !== 'make') { const zs = M.zonesOf(level), x = Math.min(...zs.map(z => z[0])), y = Math.min(...zs.map(z => z[1])), w = Math.max(...zs.map(z => z[0] + z[2])) - x, h = Math.max(...zs.map(z => z[1] + z[3])) - y, xs = [x, x + w], ys = [y, y + h]; for (const p of ed.d.parts) for (const q of M.extent(p)) { xs.push(q[0]); ys.push(q[1]); } box = [Math.max(Math.min(...xs), x - 4) - 0.35, Math.max(Math.min(...ys), y - 4) - 0.35, Math.min(Math.max(...xs), x + w + 4) + 0.35, Math.min(Math.max(...ys), y + h + 4) + 0.35]; }
  if (mode !== 'make' && (all || !level.zone)) { const tops = topsOf(level); box = [box[0], box[1] + (play ? 0.5 : 0.2), box[2], level.zone ? Math.min(box[3], Math.max(...tops) + 0.6) : box[3]]; } // no room wasted on empty sky
  // keep the level clear of the buttons, wherever this phone's cutout and gesture bar push them
  const R = s => $(s).getBoundingClientRect(), t = R('#bar').bottom + 8, foot = play ? $('.lever') && R('.lever').top - 10 : R('#foot').top;
  view.fit(box, play ? { l: R('#bar').left, r: view.w - R('#bar').right, t, b: foot ? view.h - foot : 24 } : { l: R('#rail').right + 10, r: small || all ? 10 : view.w - R('#bar').right + 222, t, b: foot ? view.h - foot : 10 }); const to = [view.x, view.y, view.z];
  if (smooth && !calm.matches) { [view.x, view.y, view.z] = was; glide = { from: was, to, t: performance.now() }; } else glide = null; poke();
}
function reveal() { // slide the selected part out from under the settings panel
  if ($('#panel').hidden) return; const s = hand().selected(); if (!s) return; const q = mode === 'make' ? mk.edge() : ed.sel.t === 'part' ? [s.x, s.y] : ed.sel.t === 'joint' ? M.jointPos(ed.d, s) : M.endPos(ed.d, s.b); if (!q) return; const x = view.toScreen(q)[0], edge = view.w - 236;
  if (x > edge) { const to = [view.x + (x - edge + 30) / view.z, view.y, view.z]; glide = { from: [view.x, view.y, view.z], to, t: performance.now() }; poke(); }
}
addEventListener('resize', () => { if (mode === 'map' || mode === 'haul') return; view.resize(); if (!moved) look(mode === 'play' || wide, false); poke(); });

// ---------- map ----------
const starsOf = i => { const s = store.stars[i] || []; return [0, 1, 2].filter(k => k !== 1 || !LEVELS[i].kit).map(k => star(s[k])).join(''); }, TABS = [...TIER, 'Community'];
const brief = l => { const c = l.changed; return [l.limit && `${l.limit} s`, c.max && `${c.max} parts`, c.need && `${c.need} of ${l.cargo.length}`, c.each?.tough && 'fragile', c.each?.tilt && 'upright', c.fit && (l.tier > 1 ? 'exact fit' : 'tight box'), l.hold >= 2 && `hold ${l.hold} s`].filter(Boolean).slice(0, 3).join(', '); };
function card(i, tier) {
  const key = keyOf(i, tier), n = `<span class="n">${i}</span><span>${esc(info(i)[0])}</span>`; if (!tier) return `<button class="lv${done(i) ? ' done' : ''}" data-lv="${i}">${n}<span class="st" aria-label="${(store.stars[i] || []).filter(Boolean).length} stars">${starsOf(i)}${LEVELS[i].kit ? '<em>Kit</em>' : ''}${done(i + 'x') ? '<em class="t2">Extreme</em>' : done(i + 'h') ? '<em class="t1">Hard</em>' : ''}</span></button>`;
  const is = open4(i, tier); return `<button class="lv t${tier}${done(key) ? ' done' : is ? '' : ' shut'}" data-lv="${key}">${n}<span class="st">${done(key) ? `${star(true)}${store.best[key]?.time.toFixed(1)} s` : is ? esc(brief(levelOf(i, tier))) : `${ICON.lock}Locked`}</span></button>`;
}
const beaten = r => r.by ? `Beaten by its maker in ${(+r.by).toFixed(1)} s` : 'Not beaten by its maker yet';
function community() {
  const list = kind => Object.entries(store[kind]).map(([ref, r]) => [ref, r, readCustom(r.d)]).filter(a => a[2]).sort((a, b) => b[1].at - a[1].at), pre = { mine: 'my-', friends: 'fr-' };
  const cards = (kind, none) => { const l = list(kind); return l.length ? `<div class="cl">${l.map(([ref, r, d]) => `<div class="own"><canvas data-pic="${pre[kind]}${ref}"></canvas><div><b>${esc(d.n)}</b><small>${kind === 'mine' ? (r.by ? `Beaten in ${(+r.by).toFixed(1)} s` : 'Not beaten yet') : done(pre.friends + ref) ? `You beat it in ${store.best[pre.friends + ref]?.time.toFixed(1)} s` : beaten(r)}</small><div class="row">${kind === 'mine' ? `<button data-make="${ref}">Edit</button>` : ''}<button data-lv="${pre[kind]}${ref}" class="on">Play</button><button data-send="${pre[kind]}${ref}">Share</button><button data-drop="${pre[kind]}${ref}" class="ic del" aria-label="Delete ${esc(d.n)}">${ICON.bin}</button></div></div></div>`).join('')}</div>` : `<p>${none}</p>`; };
  return `<section class="world"><h2>My levels</h2><p>Draw the ground, add cargo and a delivery zone, then send friends the link. The whole level travels inside it.</p><div class="acts"><button class="big" data-new>Make a level</button><button class="big alt" data-from>Start from a level</button></div>${cards('mine', '')}</section><section class="world"><h2>From friends</h2>${cards('friends', 'Open a level link somebody sent you and it shows up here.')}</section>`;
}
function map() {
  const sum = (t, f) => built.reduce((n, i) => n + f(keyOf(i, t), i), 0), got = sum(0, k => (store.stars[k] || []).filter(Boolean).length), max = sum(0, (k, i) => LEVELS[i].kit ? 2 : 3), tab = TABS[store.tab] ? store.tab : 0, count = t => sum(t, k => +done(k));
  const last = store.last && place(store.last), go = last && (done(last.key) ? built.map(i => keyOf(i, last.tier)).find((k, n) => n >= last.id && !done(k) && open4(n + 1, last.tier)) : last.key), g = go && place(go);
  $('#map').innerHTML = `<div><div class="top"><h1>Ram &amp; Pinion</h1>${g ? `<button class="big" data-lv="${g.key}">Continue: ${g.id} ${esc(g.name)}${g.tier ? `, ${TIER[g.tier]}` : ''}</button>` : ''}<button data-lv="0">Workshop<span class="wide">: build anything</span></button>${canInstall() ? '<button data-install>Install app</button>' : ''}<button data-full>Full screen</button><button data-syncing>${syncName()}</button><p>${[`${got} of ${max} stars. Play the ${built.length} levels in any order. In a kit level you only get the parts it gives you.`, `${count(1)} of ${built.length} beaten. The same levels with a box that barely fits, a clock or fewer parts. Beat Normal to open one.`, `${count(2)} of ${built.length} beaten. The box is as big as the cargo and the clock is short. Beat Hard to open one.`, 'Levels made by players.'][tab]}</p></div>
    ${haul.banner()}
    <div class="tabs seg" role="tablist">${TABS.map((t, i) => `<button role="tab" data-tab="${i}" aria-selected="${i === tab}" class="${i === tab ? 'on' : ''}">${t}</button>`).join('')}</div>
    ${tab === 3 ? community() : WORLDS.map((w, n) => `<section class="world"><h2>${n + 1}. ${esc(w.name)}</h2><p>${esc(w.idea)}</p><div class="grid">${w.levels.map((l, j) => card(n * 10 + j + 1, tab)).join('')}</div></section>`).join('')}</div>`;
  for (const c of document.querySelectorAll('[data-pic]')) { const p = place(c.dataset.pic); thumb(c, p.level, p.level.view); } if (id && tab < 3) $(`#map .grid [data-lv="${keyOf(id, tab)}"]`)?.scrollIntoView({ block: 'center' });
}
const newRef = () => { let r; do r = Math.random().toString(36).slice(2, 8); while (store.mine[r] || r.length < 4); return r; };
function create(d) { const ref = newRef(); store.mine[ref] = { d, at: Date.now() }; save(); nav({ s: 'make', ref }); return ref; }
const copyOf = p => create(fromLevel(p.level, `${p.name.slice(0, 31)}, my way`, p.job)); // any level of the game as the start of an own one
function pickLevel() {
  open(`${SHUT}<h2>Start from a level</h2><p>Opens a copy in the editor. Change anything you like, the original stays as it is. For the Hard or Extreme version, open that level and choose "Make my own version" in its menu.</p>${WORLDS.map((w, n) => `<h3>${esc(w.name)}</h3><div class="pick">${w.levels.map((l, j) => `<button data-d="from" data-i="${n * 10 + j + 1}"><b>${n * 10 + j + 1}</b>${esc(l[0])}</button>`).join('')}</div>`).join('')}`); dlg.scrollTop = 0;
}
let sureT; function drop(b) { // a second tap on the same button deletes
  if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Delete?'; clearTimeout(sureT); sureT = setTimeout(() => { if (b.isConnected) { b.classList.remove('sure'); b.innerHTML = ICON.bin; } }, 2600); return false; } return true;
}
$('#map').addEventListener('click', e => { const b = e.target.closest('button'), d = b?.dataset; if (!b || d.h) return;
  if (d.lv) { const p = place(d.lv); if (p.tier && !open4(p.id, p.tier)) toast(`Beat ${p.id} ${p.name} on ${TIER[p.tier - 1]} first.`); else nav({ s: 'build', key: p.key }); } else if (d.tab) { store.tab = +d.tab; save(); map(); $('#map').scrollTop = 0; } else if ('new' in d) create(starter()); else if ('from' in d) pickLevel(); else if (d.make) nav({ s: 'make', ref: d.make }); else if (d.send) shareLevel(place(d.send)); else if ('full' in d) full(); else if ('install' in d) install(); else if ('syncing' in d) sync.panel();
  else if (d.drop && drop(b)) { const p = place(d.drop); delete store[p.kind][p.ref]; for (const k of ['slots', 'stars', 'best']) delete store[k][p.key]; if (made === p.ref) made = null; if (here?.key === p.key) here = null; save(); map(); toast(`${p.name} deleted.`); }
});
// ---------- on the home screen ----------
let offer = null; const inApp = () => ['standalone', 'fullscreen'].some(m => matchMedia(`(display-mode:${m})`).matches) && !document.fullscreenElement || navigator.standalone, apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), canInstall = () => !inApp() && (offer || apple);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; if (mode === 'map' && B) map(); }); addEventListener('appinstalled', () => { offer = null; if (mode === 'map') map(); });
async function install() { if (offer) { const o = offer; o.prompt(); if ((await o.userChoice).outcome === 'accepted') offer = null; if (mode === 'map') map(); } else open('<h2>Put it on your home screen</h2><p>Tap the Share button of your browser, then "Add to Home Screen". The game then opens full screen and works without a connection.</p><div class="acts"><button class="big" data-d="close">Got it</button></div>'); }
async function full() { try { if (document.fullscreenElement) { await document.exitFullscreen(); return; } await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { if (!document.fullscreenElement) toast('This browser cannot do that. Turn the phone by hand.'); } }
$('#turnbtn').onclick = full; $('#turnmap').onclick = () => back({ s: isRoad() ? 'haul' : 'map' });

// ---------- top bar, tool rail ----------
const mass = kg => `${kg < 100 ? kg.toFixed(1).replace(/\.0$/, '') : Math.round(kg)} kg`;
// What stops this machine from starting: [short text for the top bar, what to do about it].
function trouble() {
  if (mode === 'make') { const p = problems(mk.d); return p.length ? [p[0], p[0]] : null; }
  const o = ed.outside.length, i = ed.inside.length; if (o) return [`${o === 1 ? 'A part is' : `${o} parts are`} outside the build zone`, 'Move everything inside the blue build zone first.'];
  if (i) return [`${i === 1 ? 'A part is' : `${i} parts are`} inside the ground or the cargo`, 'Move the red parts out of the ground and the cargo first.']; if (isRoad()) return haul.trouble(); return ed.breaks.length ? [ed.breaks[0], ed.breaks[0]] : null;
}
function status() {
  if (mode === 'make') return trouble()?.[0] || 'Ready to test.'; if (isRoad() && mode === 'play') return haul.status(); if (demo) return 'This machine beats the level.'; if (free) return 'Done. Drive on as long as you like.'; if (mode === 'play') return here.tier ? M.ruleText(level) : here.job; const t = trouble(), n = M.partCount(ed.d), who = !isRoad() && Saves.box(here).list.length > 1 ? slot.n + ': ' : '';
  if (t) return t[0]; if (ed.clash.length) return 'Red parts overlap on the same layer'; if (isRoad()) return haul.status(); if (level.kit) return who + M.kitLeft(level.kit, ed.d);
  return `${who}${n} part${n === 1 ? '' : 's'}, ${mass(M.designMass(ed.d))}${level.rules?.max ? `. At most ${level.rules.max}` : level.par?.parts ? `. Star at ${level.par.parts}` : ''}`;
}
function tally() { const w = level.win?.find(w => w.k === 'turn'); return !sim ? '' : w ? `${Math.min(w.deg, Math.abs(sim.turned || 0)).toFixed(0)}° of ${w.deg}°` : level.goals.length && sim.need > 1 ? `${Math.min(sim.got, sim.need)} of ${sim.need}` : ''; }
const unwell = () => mode !== 'play' && !!(mode === 'make' ? trouble() : ed.bad.size || ed.breaks.length || (isRoad() && haul.short()));
function stat() { const el = $('#stat'), s = status(); if (el.textContent !== s) el.textContent = s; el.classList.toggle('bad', unwell()); if (isRoad() && mode === 'build') { const g = $('#golabel'), n = haul.goLabel()[0]; if (g && g.textContent !== n) g.textContent = n; } } // while a finger is still moving something
const DOWN = '<svg class="i" viewBox="-13 -13 26 26" aria-hidden="true"><path d="M-7 -4L0 4L7 -4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function bar() {
  const say = `<span id="stat"${unwell() ? ' class="bad"' : ''}>${esc(status())}</span>`, pair = `<div class="pair"><button class="ic" data-a="undo" aria-label="Undo" title="Undo (${CMD}Z)"${hand().undoStack.length ? '' : ' disabled'}>${ICON.undo}</button><button class="ic" data-a="redo" aria-label="Redo" title="Redo (${MAC ? '⇧⌘Z' : 'Ctrl+Y'})"${hand().redoStack.length ? '' : ' disabled'}>${ICON.redo}</button></div>`;
  if (mode === 'make') { $('#bar').innerHTML = `<button class="ic" data-a="map" aria-label="Back to levels">${ICON.back}</button><button class="ttl" data-a="level" aria-label="Level settings"><b><u>${esc(mk.d.n)}</u>${ICON.pen}</b>${say}</button>${pair}<button data-a="level" class="${mk.sel?.t === 'level' ? 'on' : ''}">Level</button><button data-a="sendlevel">Share</button><button class="on go" data-a="test" data-k="Space">${ICON.play}Test</button>`; return; }
  if (isRoad()) { roadBar(say, pair); return; }
  const name = `<u>${id ? id + '  ' : ''}${esc(here.name)}</u>${here.tier ? `<i class="t${here.tier}">${TIER[here.tier]}</i>` : ''}`, t = `<div class="ttl"><b>${name}</b>${say}</div>`, nx = nextKey();
  $('#bar').innerHTML = mode === 'play' ? `<button data-a="build" data-k="Space">${demo ? 'Stop watching' : 'Change build'}</button>${t}${free ? '' : `<b class="tally" id="tally">${tally()}</b><span class="clock" id="clock">0.0</span>${level.limit ? `<span class="of">of ${level.limit} s</span>` : ''}`}<button data-a="again" class="go" data-k="R">${ICON.again}Restart</button>${free ? `<button data-a="${nx ? 'next' : 'map'}" class="on go last"${nx ? ' data-k="N"' : ''}>${nx ? 'Next level' : 'All levels'}</button>` : ''}`
    : `<button class="ic" data-a="up" aria-label="${here.kind === 'mine' ? 'Back to the level editor' : 'Back to levels'}">${ICON.back}</button><button class="ttl" data-a="builds" aria-label="Your builds for this level"><b>${name}${DOWN}</b>${say}</button>${pair}<div class="seg" role="group" aria-label="Layer for new parts" title="Layer for new parts (L)">${['Back', 'Middle', 'Front'].map((s, i) => `<button data-layer="${i}" class="${ed.layer === i ? 'on' : ''}" aria-pressed="${ed.layer === i}">${s}</button>`).join('')}</div><button class="ic help" data-a="goal" aria-label="Goal and tip" title="Goal and tip (G)" aria-expanded="${!$('#note').hidden}">?</button><button class="ic" data-a="menu" aria-label="Menu">${ICON.more}</button>${HOPS()}<button class="on go" data-a="play" data-k="Space">${ICON.play}<span>Play</span></button>`;
}
const LAYERBAR = () => `<div class="seg" role="group" aria-label="Layer for new parts" title="Layer for new parts (L)">${['Back', 'Middle', 'Front'].map((s, i) => `<button data-layer="${i}" class="${ed.layer === i ? 'on' : ''}" aria-pressed="${ed.layer === i}">${s}</button>`).join('')}</div>`;
function roadBar(say, pair) { // the same bar on the Long Haul: coins instead of a clock, and the price on the button
  const name = `<u>${esc(haul.title())}</u>`; $('#bar').innerHTML = mode === 'play' ? `<button data-a="build" data-k="Space">${demo ? 'Stop watching' : 'Garage'}</button><div class="ttl"><b>${name}</b>${say}</div>${demo ? '' : `<b class="tally" id="tally">${haul.coinsNow()} coins</b>`}<button data-a="again" class="go" data-k="R">${ICON.again}Restart</button>`
    : `<button class="ic" data-a="up" aria-label="Back to the Long Haul">${ICON.back}</button><button class="ttl" data-a="builds" aria-label="Parts bin"><b>${name}${DOWN}</b>${say}</button>${pair}${LAYERBAR()}<button class="ic help" data-a="goal" aria-label="Next stretch and jobs" title="Next stretch and jobs (G)">?</button><button class="ic" data-a="menu" aria-label="Menu">${ICON.more}</button><button class="on go" data-a="play" data-k="Space">${ICON.play}<span id="golabel">${haul.goLabel()[0]}</span></button>`;
}
// The level after this one, in the same difficulty or the hardest one that is open there.
const nextKey = () => { const i = id && nextOf(id); if (!i) return null; let t = here.tier; while (!open4(i, t)) t--; return keyOf(i, t); }, nextName = key => { const [i, t] = parseKey(key); return `Next: ${i} ${esc(info(i)[0])}${t ? `, ${TIER[t]}` : ''}`; };
// Once a level is beaten: its difficulties and the next level, right beside Play. On a phone both are behind one button.
const HOPS = () => { if (!id || !done(id)) return ''; const nx = nextKey(); return `<button class="roomy" data-a="tiers" aria-label="Difficulty: ${TIER[here.tier]}">${TIER[here.tier]}${DOWN}</button>${nx ? '<button class="roomy" data-a="hop" data-k="N">Next level</button>' : ''}<button class="ic tight" data-a="tiers" aria-label="Difficulty and next level">${ICON.hop}</button>`; };
function tiers() {
  const nx = nextKey(), mark = t => t ? star(done(keyOf(id, t))) : [0, 1, 2].filter(i => i || !level.kit).map(i => star(store.stars[id]?.[i])).join('');
  open(`${SHUT}<h2>${id} ${esc(info(id)[0])}</h2><div class="list tiers">${TIER.map((s, t) => `<button data-d="hop" data-key="${keyOf(id, t)}"${t === here.tier ? ' class="now" aria-current="true"' : ''}${open4(id, t) ? '' : ' disabled'}><b>${open4(id, t) ? '' : ICON.lock}${s}<span>${open4(id, t) ? mark(t) : ''}</span></b><small>${open4(id, t) ? esc(t ? M.ruleText(levelOf(id, t)) : info(id)[1]) : `Beat ${TIER[t - 1]} to open it.`}</small></button>`).join('')}</div><div class="acts"><button data-d="map">All levels</button>${nx ? `<button class="big" data-d="hop" data-key="${nx}">${nextName(nx)}</button>` : ''}</div>`);
}
const act = { tiers, hop: () => nav({ s: 'build', key: nextKey() }, true), map: () => back({ s: 'map' }), up: () => back(isRoad() ? { s: 'haul' } : here.kind === 'mine' ? { s: 'make', ref: here.ref } : { s: 'map' }), build: () => back({ s: 'build', key: here.key }), builds: () => isRoad() ? haul.bin() : builds(), level: () => { mk.select(mk.sel?.t === 'level' ? null : 'level'); bar(); }, sendlevel: () => shareLevel(place('my-' + made)), test() { const t = trouble(); if (t) { toast(t[1], 3600); return; } nav({ s: 'build', key: 'my-' + made }); }, again: () => { levers(); start(); bar(); poke(); }, next: () => back({ s: 'build', key: nextKey() }), undo: () => { hand().undo(); panel(); }, redo: () => { hand().redo(); panel(); }, menu: () => isRoad() ? haul.menu() : menu(), goal: () => isRoad() ? haul.card() : goal($('#note').hidden), play() { const t = trouble(); if (t) { toast(t[1], 3600); if (ed.outside.length && !moved) look(false, true); return; } if (isRoad() && !haul.leave()) return; nav({ s: 'play', key: here.key }); } };
const onLayer = n => { ed.layer = n; flash = n; clearTimeout(flashT); flashT = setTimeout(() => { flash = null; poke(); }, 700); bar(); poke(); };
$('#bar').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.layer) onLayer(+b.dataset.layer); else act[b.dataset.a]?.(); });
function rail() { const r = $('#rail'); r.hidden = mode !== 'build' && mode !== 'make'; if (mode === 'make') { r.innerHTML = mk.tools.map(([t, n, i], k) => `<button data-t="${t}" data-k="${k + 1}" class="${mk.tool === t ? 'on' : ''}" aria-pressed="${mk.tool === t}">${ICON[i]}${n}</button>`).join(''); return; } r.innerHTML = TOOLS.filter(t => (!level.tools || level.tools.includes(t)) && (!KIND[t] || M.allows(level, KIND[t]))).map(t => `<button data-t="${t}" data-k="${TOOLS.indexOf(t) + 1}" class="${ed.tool === t ? 'on' : ''}" aria-pressed="${ed.tool === t}">${ICON[t]}${cap(t)}</button>`).join(''); }
const HINT = { pose: 'Drag any part to pose the machine. Tap one for its settings.', plate: 'Drag out a rectangle. Pull the diamonds to add corners.', wheel: 'Tap to place a wheel, or drag to size it.', pin: 'Tap where two parts overlap. They will swing.', weld: 'Tap where two parts overlap. They become one solid piece.', motor: 'Tap a pin or an overlap to power it.', cylinder: 'Drag from one part to another.', magnet: 'Tap to place a magnet, or drag to size it. The bright side pulls steel.' }, hinted = new Set();
function tool(t) { const h = hand(), say = mode === 'make' ? mk.hint(t) : HINT[t], k = mode + t; h.cancel(); h.tool = t; rail(); if (mode === 'make') { panel(); bar(); } if (!hinted.has(k)) { hinted.add(k); toast(say); } poke(); }
$('#rail').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) tool(b.dataset.t); });
const goal = on => { clearTimeout(tourT); note(on); if (level.zone && (on || (wide && !moved))) look(on, true); }; // the whole level while the goal card is open, then back to the build zone
function note(on) { const n = $('#note'); n.hidden = !on || mode !== 'build'; $('[data-a=goal]')?.setAttribute('aria-expanded', !n.hidden); if (!on || !here) return; const made4 = here.kind === 'friends' ? beaten(here.rec) + '.' : '';
  n.innerHTML = `<button data-x>Got it</button><b>${esc(here.job)}</b><span>${esc(here.tier ? '' : level.tip || made4)}</span>${M.ruleText(level) ? `<em>${esc(M.ruleText(level))}</em>` : ''}<span class="pc">Press <u>?</u> for all keyboard shortcuts.</span>${id && done(id) ? `<div class="seg" role="group" aria-label="Difficulty">${TIER.map((s, t) => `<button data-tier="${t}" class="${t === here.tier ? 'on' : ''}"${open4(id, t) ? '' : ' disabled'}>${open4(id, t) ? '' : ICON.lock}${s}</button>`).join('')}</div>` : ''}`; }
$('#note').addEventListener('click', e => { const t = e.target.closest('[data-tier]'); if (t) { if (+t.dataset.tier !== here.tier) nav({ s: 'build', key: keyOf(id, +t.dataset.tier) }, true); } else if (e.target.closest('[data-x]')) goal(false); });

// ---------- settings for the selected thing ----------
const FMT = { speed: v => `${Math.round(v / 6)} rpm`, torque: v => `${v} N·m`, out: v => `${(+v).toFixed(2)} m/s`, in: v => `${(+v).toFixed(2)} m/s`, force: v => `${(v / 1000).toFixed(1)} kN`, len: v => `${(+v).toFixed(2)} to ${(v * (1 + M.STROKE)).toFixed(2)} m`, r: v => `${(+v).toFixed(2)} m`, size: v => `${(+v).toFixed(2)} m, holds ${Math.round(M.magnetForce(v) / 9.8 / 5) * 5} kg` };
const LAYERS = [[0, 'Back'], [1, 'Middle'], [2, 'Front']];
function panel() {
  const p = $('#panel'), h4 = mode === 'make' && mk.panel(), s = mode === 'build' && ed.selected(), top = p.scrollTop; p.hidden = !s && !h4; app.classList.toggle('haspanel', !p.hidden); if (h4) { p.innerHTML = h4; p.scrollTop = top; return; } if (!s) return;
  const sl = (k, n, a, b, st, first) => slide(k, n, s[k], a, b, st, FMT[k], first);
  const ru = level.rules || {}, live = ru.auto && s.mode === 'auto' ? '<p>Runs on Auto from the moment you press Play.</p>' : segs('mode', [['live', 'Live lever'], ['auto', 'Auto']], s.mode, 'Control'), lev = s.mode === 'live' ? '<div class="cap">Lever</div>' + segs('lever', M.LEVERS.map((n, i) => [i, n]), s.lever, 'Lever') : '', kind = k => segs('kind', [['pin', 'Pin'], ['weld', 'Weld'], ['motor', 'Motor']].filter(([t]) => t === k || ((!level.tools || level.tools.includes(t)) && (t !== 'motor' || M.allows(level, 'motor')))), k, 'Type of joint');
  const gear = ed.gear(), n = gear ? ed.same(gear).length : 0, take = gear && ed.canPaste() ? '<div class="row take"><button data-do="pasteset" class="on">Paste settings</button></div>' : '', give = gear ? row(['copyset', 'Copy settings']) + (n > 1 && ed.same(gear).some(x => x !== s && ed.differs(x, gear, M.settingsOf(gear, s))) ? row(['spread', `Same for all ${n} ${{ motor: 'motors', cyl: 'cylinders', magnet: 'magnets' }[gear]}`]) : '') : '';
  const P = isRoad() && mode === 'build' ? haul.PANEL : null, kind4 = { part: 'part', joint: 'joint', cyl: 'cyl' }[ed.sel?.t], worth = P ? P.worth(s, kind4) : '', holds = P && kind4 !== 'part' ? P.holds(s, s.at || [s.a, s.b]) : '';
  const still = `<div class="row"><button data-do="hold" class="${s.hold ? 'on' : ''}" aria-pressed="${!!s.hold}">${s.hold ? 'Held still: tap to release' : 'Hold still while building'}</button></div>`; let h;
  if (ed.sel.t === 'part' && M.isMagnet(s)) h = head('Magnet', mass(M.partMass(s))) + take + worth + slide('size', 'Size', M.magnetSize(s), M.LIMITS.magnet[0], M.LIMITS.magnet[1], 0.05, FMT.size) + '<div class="cap">Pulls from</div>' + segs('face', [[0, 'Below'], [1, 'Right'], [2, 'Above'], [3, 'Left']], [0, 1, 2, 3].find(n => Math.abs(Math.sin((s.a - n * Math.PI / 2) / 2)) < 0.01), 'Pulls from')
    + (ru.auto && s.mode === 'auto' ? '<p>Always on here.</p>' : segs('mode', [['live', 'Switch'], ['auto', 'Always on']], s.mode, 'Control')) + (s.mode === 'live' ? '<div class="cap">Lever</div>' + segs('lever', M.LEVERS.map((n, i) => [i, n]), s.lever, 'Lever') + '<div class="cap">When you press Play</div>' + segs('on', [[0, 'Off'], [1, 'On']], s.on ? 1 : 0, 'When you press Play') + '<div class="cap">Goes on when pushed</div>' + segs('dir', [[-1, 'Left'], [1, 'Right']], s.dir, 'Goes on when pushed') : '')
    + '<div class="cap">Layer</div>' + segs('l', LAYERS, s.l, 'Layer') + still + give + row(['copy', 'Copy magnet'], ['del', 'Delete', 'del']) + '<p>It holds steel parts on its own layer, and steel things in the level on any layer.</p>';
  else if (ed.sel.t === 'part') h = head(s.k === 'w' ? 'Wheel' : 'Plate', mass(M.partMass(s))) + worth + (s.k === 'w' ? sl('r', 'Radius', M.LIMITS.wheel[0], M.LIMITS.wheel[1], 0.01) : '') + '<div class="cap">Material</div>' + segs('m', Object.entries(M.MATS).filter(([k, m]) => !m.own && (!m.road || (level.road && level.breaks) || s.m === k)).map(([k, m]) => [k, m.road ? 'Alu' : m.name]), s.m, 'Material') + '<div class="cap">Layer</div>' + segs('l', LAYERS, s.l, 'Layer') + (s.k === 'p' && ed.tool === 'plate' ? '<p>Drag corners to reshape. Pull a diamond to add one.</p>' : '') + still + row(...(s.k === 'p' ? [['flip', 'Flip']] : []), ['copy', 'Copy'], ['del', 'Delete', 'del']) + '<p>Hold still is for posing. On Play everything can move except blue bolts.</p>';
  else if (ed.sel.t === 'joint') h = head(cap(s.k), s.k === 'weld' ? 'solid' : s.k === 'pin' ? 'swings freely' : '') + take + worth + kind(s.k) + holds + (s.k === 'motor' ? live + (P ? P.motor(s) : ru.speed && s.speed === ru.speed ? `<p>Always runs at ${FMT.speed(ru.speed)} here.</p>` : ru.speed ? sl('speed', 'Speed', ru.speed, ru.speed + 6, 6) : sl('speed', 'Speed', 30, 900, 6, 360)) + (P ? '' : sl('torque', 'Strength', 10, 1500, 10, 750)) + lev + '<div class="cap">When stopped</div>' + segs('stop', [['brake', 'Brake'], ['coast', 'Coast']], s.stop, 'When stopped') + segs('dir', [[-1, 'Turns left'], [1, 'Turns right']], s.dir, 'Direction') : '') + give + row(['del', 'Delete', 'del']);
  else h = head('Cylinder', 'stays put') + take + worth + holds + live + sl('len', 'Length', M.LIMITS.len[0], M.maxLen(level), 0.01, 1.25) + sl('out', 'Speed out', 0.05, 2, 0.01, 0.75) + sl('in', 'Speed in', 0.05, 2, 0.01, 0.75) + sl('force', 'Strength', 500, ru.force ?? 30000, 500) + '<p>It pushes your machine back just as hard. Motor wheels brake when you let go. Plain wheels roll away.</p>' + lev + segs('dir', s.mode === 'live' ? [[1, 'Normal'], [-1, 'Reversed']] : [[1, 'Pushes'], [-1, 'Pulls']], s.dir, 'Direction') + '<div class="cap">Drawn on layer</div>' + segs('l', LAYERS, s.l, 'Layer') + give + row(['del', 'Delete', 'del']);
  p.innerHTML = h; p.scrollTop = top;
}
$('#panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.dataset.by) return; if ('x' in b.dataset) { hand().select(null); bar(); return; } if (mode === 'make') { mk.press(b.dataset); level = mk.level(); panel(); bar(); poke(); return; }
  if (b.dataset.do) { ({ del: () => ed.remove(), copy: () => ed.copy(), flip: () => ed.flip(), hold: () => ed.hold(), copyset: () => ed.copySet(), pasteset: () => ed.pasteSet(), spread: () => ed.spread() })[b.dataset.do](); panel(); bar(); poke(); return; }
  const k = b.dataset.set, v = ['mode', 'm', 'stop', 'kind'].includes(k) ? b.dataset.v : +b.dataset.v; if (!k) return;
  if (k === 'kind') ed.set(s => ed.convert(s, v)); else if (k === 'face') ed.face(v); else if (k === 'on') ed.set(s => { if (v) s.on = 1; else delete s.on; }); else ed.set(s => { s[k] = v; }); panel(); bar(); poke();
});
let lenTold = false; sliders($('#panel'));
function num(e, done) { if (mode === 'make') { mk.slide(e.target, done); level = mk.level(); if (done) bar(); poke(); return; } const k = e.target.dataset.num; if (!k) return; const v = +e.target.value, own = k === 'watt' || k === 'gear'; const say = v => { e.target.closest('.s').querySelector('b').textContent = (own ? haul.FMT : FMT)[k](v); }; say(v); const s = ed.selected(); if (!s) return; if (k === 'len') { const no = ed.resize(s, v); say(s.len); e.target.value = s.len; if (no && !lenTold) toast(no, 4000); lenTold = !done && !!(no || lenTold); } else ed.set(x => { if (own) { haul.set(x, k, v); return; } if (k === 'size') { x.pts = M.magnetPts(v); ed.s = v; return; } x[k] = v; }, false); if (done) { if (k === 'size') ed.reshaped(); ed.commit(); if (isRoad()) panel(); } else stat(); poke(); }
$('#panel').addEventListener('input', e => num(e, false)); $('#panel').addEventListener('change', e => num(e, true));

// ---------- touch, mouse, keys on the canvas ----------
const fingers = new Map(); let pinch = null, pan = null; const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId); const q = at(e); fingers.set(e.pointerId, q); glide = null; clearTimeout(tourT);
  if (fingers.size === 2) { hand().cancel(); pan = null; const [a, b] = [...fingers.values()]; pinch = { d: M.dist(a, b), c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; poke(); return; } if (fingers.size > 2) return;
  if (mode === 'play' || e.button) { pan = q; return; } if (document.activeElement?.matches('input')) document.activeElement.blur(); hand().down(view.toWorld(...q)); poke();
});
cv.addEventListener('pointermove', e => {
  if (!fingers.has(e.pointerId)) return; const q = at(e); fingers.set(e.pointerId, q);
  if (pinch) { if (fingers.size < 2) return; const [a, b] = [...fingers.values()], d = M.dist(a, b), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; view.x -= (c[0] - pinch.c[0]) / view.z; view.y += (c[1] - pinch.c[1]) / view.z; view.zoomAt(c[0], c[1], d / pinch.d); pinch = { d, c }; moved = true; poke(); return; }
  if (pan) { view.x -= (q[0] - pan[0]) / view.z; view.y += (q[1] - pan[1]) / view.z; pan = q; moved = true; poke(); return; }
  const h = hand(); if (h.act) { h.move(view.toWorld(...q)); if (h.act.k === 'pan') moved = true; if (mode === 'make') level = mk.level(); if (h.act.moved && h.act.k !== 'pan') stat(); poke(); }
});
const lift = (e, ok) => { if (!fingers.delete(e.pointerId)) return; if (pinch) { if (!fingers.size) pinch = null; return; } if (pan) { pan = null; return; } const h = hand(); if (ok) { const before = h.sel; h.up(view.toWorld(...at(e))); if (mode === 'make') { level = mk.level(); rail(); } bar(); panel(); if (h.sel && h.sel !== before) reveal(); } else h.cancel(); poke(); };
cv.addEventListener('pointerup', e => lift(e, true)); cv.addEventListener('pointercancel', e => lift(e, false)); cv.addEventListener('contextmenu', e => e.preventDefault());
// Trackpad: two fingers pan, a pinch zooms (browsers report it as scrolling with Ctrl held; Safari has events of its own). A mouse wheel with notches zooms, where it can be told apart: a Mac does not say, there it pans and Ctrl or Cmd zooms.
let wheelT = 0, notched = false; const zoomBy = (e, k) => { glide = null; moved = true; view.zoomAt(...at(e), k); poke(); };
app.addEventListener('wheel', e => {
  const lines = e.deltaMode === 1, zoom = e.ctrlKey || e.metaKey; if (e.target.closest('#panel') && !zoom) return; e.preventDefault(); // or a swipe to the side would leave the page
  if (e.timeStamp - wheelT > 250) notched = !e.deltaX && (lines || (Math.abs(e.deltaY) >= 50 && e.wheelDeltaY % 120 === 0 && Math.abs(e.wheelDeltaY) !== 3 * Math.abs(e.deltaY))); wheelT = e.timeStamp; const u = lines ? 30 : 1, dx = e.deltaX * u, dy = e.deltaY * u;
  if (zoom || (notched && !dx)) { zoomBy(e, Math.exp(-Math.max(-60, Math.min(60, dy)) * (e.ctrlKey && !notched ? 0.012 : 0.004))); return; }
  const [x0, y0, x1, y1] = level.view, m = mode === 'make' || !level.zone ? 30 : 4, keep = (now, by, lo, hi) => Math.max(Math.min(lo - m, now), Math.min(Math.max(hi + m, now), now + by)); // its momentum must not carry the level out of sight
  glide = null; moved = true; view.x = keep(view.x, dx / view.z, x0, x1); view.y = keep(view.y, -dy / view.z, y0, y1); poke();
}, { passive: false });
let grown = 1; for (const k of ['gesturestart', 'gesturechange', 'gestureend']) app.addEventListener(k, e => { e.preventDefault(); if (k === 'gesturestart') grown = 1; else if (k === 'gesturechange' && !fingers.size) { zoomBy(e, e.scale / grown); grown = e.scale; } }, { passive: false });
const held = new Set(), KEYS = { KeyQ: [0, 1], KeyA: [0, -1], KeyW: [1, 1], KeyS: [1, -1], KeyE: [2, 1], KeyD: [2, -1], KeyT: [3, 1], KeyG: [3, -1] };
const leverOf = c => { if (KEYS[c]) return KEYS[c]; const u = order(), h = u[0], v = u[1] ?? h; return { ArrowRight: [h, 1], ArrowLeft: [h, -1], ArrowUp: [v, 1], ArrowDown: [v, -1] }[c]; };
const after = () => { if (mode === 'make') { level = mk.level(); rail(); } bar(); panel(); poke(); }, nextTool = n => { const t = mode === 'make' ? mk.tools[n]?.[0] : TOOLS[n], b = t && $(`#rail [data-t="${t}"]`); if (b) tool(t); else if (t) toast(`${cap(t)}: not in this level.`); };
const zoomed = k => { glide = null; moved = true; view.zoomAt(view.w / 2, view.h / 2, k); poke(); };
// Keys that do something with the selected thing, in the build screen and in the level editor.
const EDIT = {
  c: () => ed.sel?.t === 'part' ? ed.copy() : ed.copySet(), f: () => ed.other(), h: () => ed.hold(), g: () => act.goal(), b: () => act.builds(),
  l() { const s = ed.selected(); if (!s) onLayer((ed.layer + 1) % 3); else if (ed.sel.t !== 'joint') ed.set(s => { s.l = (s.l + 1) % 3; }); },
}, MAKE = { c: () => { if (mk.sel?.t === 'item') mk.copy(); }, l: () => act.level() }, WAY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
let pushed = false; // arrows and Q / E are one undo step from pressing to letting go
const letGo = () => { if (!pushed) return; pushed = false; if (mode === 'build' || mode === 'make') { hand().commit(); after(); } };
addEventListener('pointerdown', () => letGo(), true);
addEventListener('keydown', e => {
  if (mode === 'map' || mode === 'haul' || e.isComposing || e.target.matches?.('input:not([type=range])')) return; const c = e.code, k = e.key.toLowerCase(), cmd = e.metaKey || e.ctrlKey, stop4 = () => e.preventDefault();
  if (dlg.open) { cardKey(e, c, k, cmd); return; }
  if (pushed && !WAY[c] && c !== 'KeyQ' && c !== 'KeyE') letGo(); if (mode !== 'play' && hand().act && c !== 'Escape') return; // one thing at a time
  if ((c === 'Space' || c === 'Enter') && e.target.matches?.('button')) return; // reached with the Tab key: then it presses that button
  if (cmd && mode !== 'play' && !e.altKey) { const h = hand(), f = k === 'z' ? (e.shiftKey ? act.redo : act.undo) : k === 'y' ? act.redo : mode !== 'build' || String(getSelection()) ? null : k === 'c' && h.sel ? () => ed.pick() : k === 'v' && ed.clip ? () => ed.put() : null; if (f) { stop4(); f(); after(); } return; }
  if (cmd || e.altKey) return;
  if (c === 'Space') { stop4(); if (!e.repeat && !target) (mode === 'play' ? act.build : mode === 'make' ? act.test : act.play)(); return; }
  if (e.key === '?') { stop4(); shortcuts(); return; } if (e.key === '+' || e.key === '=') { zoomed(1.2); return; } if (e.key === '-') { zoomed(1 / 1.2); return; } if (c === 'Digit0') { look(moved || !wide, true); return; }
  if (mode === 'play') {
    if (c === 'Escape') { if (!target) act.build(); } else if (c === 'KeyR') { if (!e.repeat) act.again(); } else if (c === 'KeyN') { if (free && nextKey() && !target) act.next(); }
    else if (c === 'KeyM') { const l = order().find(isSwitch); if (!demo && l != null && !e.repeat) setLever(l, -(side(l) || -1)); } else if (!demo && leverOf(c)?.[0] != null) { stop4(); held.add(c); keys(); } return;
  }
  const h = hand(); if (WAY[c]) { if (e.target.matches?.('input')) return; stop4(); const by = e.shiftKey ? 0.01 : 0.05, [x, y] = WAY[c]; if (h.nudge(x * by, y * by)) { pushed = true; if (mode === 'make') level = mk.level(); stat(); } else if (!h.sel) { glide = null; moved = true; view.x += x * 60 / view.z; view.y += y * 60 / view.z; } poke(); return; }
  if (/^Digit[1-8]$/.test(c)) { nextTool(+c[5] - 1); return; }
  if (c === 'Delete' || c === 'Backspace') { stop4(); if (h.sel) { h.remove(); after(); } return; }
  if (c === 'Escape') { if (h.act) h.cancel(); else if (h.sel) h.select(null); else goal(false); after(); return; }
  if (mode === 'build' && e.shiftKey && (k === 'c' || k === 'v')) { if (k === 'c') { if (!ed.copySet()) toast('Select a motor, cylinder or magnet to copy its settings.'); } else ed.pasteSet(); after(); return; }
  if (mode === 'build' && (k === 'q' || k === 'e')) { if (!ed.sel) return; ed.rotate((k === 'q' ? 1 : -1) * Math.PI / 36); pushed = true; stat(); poke(); return; }
  if (mode === 'build' && k === 'n' && !e.repeat && !e.shiftKey && id && done(id) && nextKey()) { act.hop(); return; }
  const f = !e.repeat && !e.shiftKey && (mode === 'make' ? MAKE : EDIT)[k]; if (f) { f(); if (!dlg.open) after(); }
});
// While a card is open: the keys of its buttons, and Enter for the main one.
function cardKey(e, c, k, cmd) {
  if (cmd || e.altKey) return; if (dlg.querySelector('.keys')) { if (e.key === '?' || c === 'Space') { e.preventDefault(); if (!e.repeat) dlg.close(); } return; } if (mode !== 'play' || (['Space', 'Enter'].includes(c) && document.activeElement !== first)) return;
  const s = { Space: '[data-d=build]', KeyR: '[data-d=again]', KeyN: '.big[data-d=go]', Enter: '.big' }[c], b = s && dlg.querySelector(s); if (b) { e.preventDefault(); if (!e.repeat) b.click(); }
}
const KEYLIST = [['Building', [['Space', 'Play'], ['1 to 8', 'Pick a tool'], ['C', 'Copy the part'], ['F', 'Flip a plate, turn a magnet, reverse a motor or cylinder'], ['Q  E', 'Turn left, turn right'], ['← ↑ ↓ →', 'Move, with Shift by 1 cm'], ['L', 'Next layer'], ['H', 'Hold still'], ['Delete', 'Delete'], ['Shift C', 'Copy settings of a motor, cylinder or magnet'], ['Shift V', 'Paste settings'], [`${CMD}C  ${CMD}V`, 'Copy, paste'], [MAC ? '⌘Z  ⇧⌘Z' : 'Ctrl+Z  Ctrl+Y', 'Undo, redo'], ['G', 'Goal and tip'], ['B', 'Your builds'], ['N', 'Next level, once this one is done'], ['Esc', 'Close the settings']]],
  ['Playing', [['Space', 'Back to building'], ['R', 'Restart'], ['← →  ↑ ↓', 'The first two levers'], ['Q A', 'Lever A'], ['W S', 'Lever B'], ['E D', 'Lever C'], ['T G', 'Lever D'], ['M', 'Magnet on, off'], ['N', 'Next level, once this one is done']]], ['View', [['+  −', 'Zoom'], ['0', 'Whole level and back'], ['?', 'This list']]]];
function shortcuts() { held.clear(); keys(); const part = ([n, l]) => `<h3>${n}</h3><dl>${l.map(([k, s]) => `<dt>${k.split('  ').map(x => `<kbd>${x}</kbd>`).join(' ')}</dt><dd>${s}</dd>`).join('')}</dl>`; open(`${SHUT}<h2>Keyboard shortcuts</h2><div class="keys"><div>${part(KEYLIST[0])}</div><div>${part(KEYLIST[1])}${part(KEYLIST[2])}</div></div>`); }
app.addEventListener('click', e => { if (e.detail) document.activeElement?.closest?.('button')?.blur(); }); // a button that was clicked must not catch the space bar afterwards
addEventListener('keyup', e => { if (WAY[e.code] || e.code === 'KeyQ' || e.code === 'KeyE') letGo(); if (held.delete(e.code)) keys(); }); addEventListener('blur', () => { letGo(); held.clear(); keys(); });

// ---------- playing ----------
const driven = () => [...machine().joints.filter(j => j.k === 'motor'), ...machine().cyls, ...machine().parts.filter(M.isMagnet)].filter(x => x.mode === 'live'), used = () => [...new Set(driven().map(x => x.lever))].sort(), horiz = l => machine().joints.some(j => j.k === 'motor' && j.mode === 'live' && j.lever === l);
// A lever that only works magnets is a switch: it stays where you put it. side(): which way it points now, 1 right, -1 left, 0 when its magnets disagree.
const on4 = l => driven().filter(x => x.lever === l), isSwitch = l => on4(l).length > 0 && on4(l).every(M.isMagnet), lit = m => sim ? !!sim.magnets.find(x => x.p.id === m.id)?.on : !!m.on, order = () => used().sort((a, b) => horiz(b) - horiz(a) || isSwitch(a) - isSwitch(b) || a - b);
const side = l => { if (lever[l]) return Math.sign(lever[l]); const s = new Set(on4(l).map(m => lit(m) ? m.dir : -m.dir)); return s.size === 1 ? [...s][0] : 0; };
const lever = [0, 0, 0, 0];
function setLever(l, v) { lever[l] = Math.abs(v) < 0.08 ? 0 : v; const el = $(`[data-l="${l}"]`); if (el?.matches('.sw')) { const k = side(l), ms = on4(l), is = m => lever[l] ? m.dir === k : lit(m); el.querySelector('i').style.transform = `translateX(${k * (el.clientWidth / 2 - 29)}px)`; el.setAttribute('aria-checked', ms.some(is)); el.classList.toggle('lit', ms.some(is)); } else if (el) { el.querySelector('i').style.transform = `translateX(${v * (el.clientWidth / 2 - 29)}px)`; el.setAttribute('aria-valuenow', v.toFixed(2)); } }
function keys() { if (mode !== 'play' || demo) return; const v = [0, 0, 0, 0]; for (const c of held) { const k = leverOf(c); if (k) v[k[0]] += k[1]; } for (const l of used()) if (v[l] || !isSwitch(l)) setLever(l, Math.max(-1, Math.min(1, v[l]))); }
function levers() {
  const box = $('#levers'); box.innerHTML = ''; lever.fill(0); held.clear(); if (mode !== 'play') return;
  const u = order(), flip = u.find(isSwitch), ends = l => { if (isSwitch(l)) { const s = new Set(on4(l).map(m => m.dir)); return s.size > 1 ? ['◀', '▶'] : s.has(1) ? ['Off', 'On'] : ['On', 'Off']; } const cs = driven().filter(x => x.lever === l && x.out != null); return horiz(l) || new Set(cs.map(c => c.dir)).size !== 1 ? ['◀', '▶'] : cs[0].dir > 0 ? ['In', 'Out'] : ['Out', 'In']; }, first = u.find(l => l !== u[0]), hint = l => l === flip ? 'M' : l === u[0] ? '← →' : l === first ? '↓ ↑' : ['A Q', 'S W', 'D E', 'G T'][l], html = l => `<div class="lever${isSwitch(l) ? ' sw' : ''}" data-l="${l}" ${isSwitch(l) ? `role="switch" aria-checked="false" aria-label="Magnet ${M.LEVERS[l]}"` : `role="slider" aria-label="Lever ${M.LEVERS[l]}" aria-valuemin="-1" aria-valuemax="1" aria-valuenow="0"`}><s>${ends(l)[0]}</s><i>${M.LEVERS[l]}</i><s>${ends(l)[1]}</s><small><kbd>${hint(l)}</kbd><b></b></small></div>`; // driving lever under the left thumb
  box.innerHTML = `<div>${u.slice(0, u.length > 3 ? 2 : 1).map(html).join('')}</div><div>${u.slice(u.length > 3 ? 2 : 1).map(html).join('')}</div>`;
  for (const el of box.querySelectorAll('.lever')) { const l = +el.dataset.l; let on = false; const to = e => { const r = el.getBoundingClientRect(), v = (e.clientX - r.left - r.width / 2) / (r.width / 2 - 29); setLever(l, Math.max(-1, Math.min(1, v))); };
    if (isSwitch(l)) setLever(l, 0); if (demo) continue; if (isSwitch(l)) { el.onpointerdown = () => setLever(l, -(side(l) || -1)); continue; } el.onpointerdown = e => { on = true; el.setPointerCapture(e.pointerId); to(e); }; el.onpointermove = e => { if (on) to(e); }; el.onpointerup = el.onpointercancel = () => { on = false; setLever(l, 0); }; }
}
function start() { stop(); if (isRoad()) { const r = haul.begin(demo); sim = r.sim; level = r.level; } else sim = createSim(B, level, demo ? M.clone(demo.d) : JSON.parse(ed.last)); if (demo) demo.play = player(demo.track); steps = 0; free = false; ended = false; slidTold = tornTold = false; acc = 0; look(true, false); for (const l of [0, 1, 2, 3]) setLever(l, 0); if ($('#clock')) { $('#clock').textContent = '0.0'; $('#tally').textContent = tally(); } }
let slidTold = false, tornTold = false, loadT = 0;
function loads() { // how hard each cylinder lever is working, a few times a second
  if (performance.now() - loadT < 150) return; loadT = performance.now(); for (const el of document.querySelectorAll('.lever')) { const cs = machine().cyls.filter(c => c.mode === 'live' && c.lever === +el.dataset.l); if (!cs.length) { magnetLoad(el); continue; } const p = Math.round(100 * Math.max(...cs.map(c => sim.load(c.id)))), at = f => cs.every(c => f(c, sim.len(c.id))), b = el.querySelector('small b'); b.textContent = at((c, L) => L > M.reach(c) - 0.01) ? 'Fully out' : at((c, L) => L < c.len + 0.01) ? 'Fully in' : p >= 97 ? 'Too heavy' : `Load ${p}%`; b.classList.toggle('max', b.textContent === 'Too heavy'); }
}
// What the magnets of one lever are doing: holding something (and how hard that tugs), or just on or off.
function magnetLoad(el) { const l = +el.dataset.l, ms = sim.magnets.filter(m => m.p.mode === 'live' && m.p.lever === l), b = el.querySelector('small b'); if (!ms.length) return; if (el.matches('.sw')) setLever(l, lever[l]); const top = ms.filter(m => m.held.length).sort((a, b) => b.load - a.load)[0], slip = ms.some(m => m.idle.size); b.textContent = slip ? 'Too heavy' : top ? `Holding, ${Math.round(100 * top.load)}%` : ms.every(m => m.on) ? 'On' : ms.some(m => m.on) ? 'One on' : 'Off'; b.classList.toggle('max', slip); }
function stop() { haul.stop(); if (sim) { sim.destroy(); sim = null; } }
const LOST = { fell: 'Out of reach', broke: 'Broken', tipped: 'Tipped over', stack: 'The stack fell', time: 'Out of time' };
function lost() { open(`<h2>${LOST[sim.why]}</h2><p>${sim.why === 'time' ? `You have ${level.limit} seconds in this level.` : WHY[sim.why]}</p><div class="acts"><button data-d="build" data-k="Space">Change build</button><button class="big" data-d="again" data-k="R">Try again</button></div>`); }
function finish() {
  if (demo) { const n = M.partCount(demo.d); open(`<h2>That is one way to do it</h2><p>${n} part${n === 1 ? '' : 's'}, ${sim.t.toFixed(1)} seconds. There are many others.</p><div class="acts"><button data-d="build" data-k="Space">Back to my build</button><button data-d="keep">Load this machine</button><button class="big" data-d="again" data-k="R">Watch again</button></div>`); return; }
  const n = M.partCount(ed.d), t = Math.round(sim.t * 10) / 10, k = here.key, b = store.best[k] || {}, li = (on, s, x) => `<li>${star(on)}${s}<small>${x}</small></li>`, go = (key, s, big) => `<button data-d="go" data-key="${key}"${big ? ' class="big"' : ''}>${s}</button>`; let marks = '', next = '';
  if (here.id && !here.tier) {
    const p = level.par || {}, old = store.stars[k] || [], now = [true, !level.kit && n <= p.parts, t <= p.time], nx = nextOf(id); store.stars[k] = now.map((x, i) => x || !!old[i]);
    marks = `${li(true, 'Delivered', '')}${level.kit ? '' : li(now[1], `${p.parts} part${p.parts === 1 ? '' : 's'} or fewer`, `you used ${n}`)}${li(now[2], `${p.time} seconds or less`, `you took ${t.toFixed(1)}`)}`; next = go(k + 'h', done(k + 'h') ? 'Hard' : 'Try Hard') + (nx ? go(nx, nextName(nx), 1) : '<button class="big" data-d="map">All levels</button>');
  } else {
    store.stars[k] = [true]; const nx = here.id && nextKey(); marks = li(true, here.id ? `${TIER[here.tier]} beaten` : 'Delivered', `${t.toFixed(1)} s${level.limit ? ` of ${level.limit}` : ''}, ${n} part${n === 1 ? '' : 's'}`);
    if (here.kind === 'mine') { here.rec.by = t; next = '<button class="big" data-d="sharelevel">Share this level</button>'; } else next = (here.tier === 1 ? go(id + 'x', done(id + 'x') ? 'Extreme' : 'Try Extreme') : '') + (nx ? go(nx, nextName(nx), 1) : '<button class="big" data-d="map">All levels</button>');
  }
  store.best[k] = { parts: Math.min(n, b.parts ?? 1e9), time: Math.min(t, b.time ?? 1e9) }; slot.won = Math.max(slot.won || 0, here.tier + 1); keep4();
  open(`<h2>${esc(here.name)}: done</h2><ul class="goals">${marks}</ul><div class="acts"><button data-d="build" data-k="Space">Change build</button><button data-d="share">Share</button><button data-d="again" data-k="R">Play again</button><button data-d="close" data-k="Esc">Keep playing</button>${next}</div>`);
}
const dact = {
  build: () => act.build(), again: () => act.again(), map: () => act.map(), share, builds, close() {}, // closing the "done" card any way at all means: keep playing
  go: b => back({ s: 'build', key: b.dataset.key }), hop: b => { if (b.dataset.key !== here.key) nav({ s: 'build', key: b.dataset.key }, true); }, sharelevel: () => shareLevel(here), keys: () => shortcuts(), edit: () => nav({ s: 'make', ref: here.ref }, true), remix() { if (here.d) create({ ...readCustom(here.d), n: `${here.name.slice(0, 31)}, my way` }); else copyOf(here); }, from(b) { const p = place(b.dataset.i); copyOf(p); toast(`This is your copy of ${p.name}. Change anything.`); },
  watch: orToast(() => nav({ s: 'play', key: here.key, watch: 1 })), example: orToast(x => { into(x.d, 'Example', 'Opened as a build of its own. Your machine is still in the list.'); }),
  keep() { const x = demo; back({ s: 'build', key: here.key }); addEventListener('popstate', () => into(x.d, 'Example', 'Opened as a build of its own. Your machine is still in the list.'), { once: true }); }, clear() { ed.replace(M.emptyDesign()); tool('plate'); toast('Cleared. Undo brings it back.'); }, full,
  async copy() { const i = dlg.querySelector('input'); try { await navigator.clipboard.writeText(i.value); toast('Link copied.'); } catch { i.select(); toast('Copy the selected link.'); return true; } }, async send(b) { try { await navigator.share({ title: `Ram & Pinion: ${b.dataset.name}`, url: dlg.querySelector('input').value }); } catch { /* closed the share sheet */ } },
};
// ---------- the builds of this level ----------
const BADGE = ['', 'Normal done', 'Hard done', 'Extreme done'];
function builds() {
  const b = Saves.box(here), n = b.list.length;
  open(`${SHUT}<h2>Your builds</h2><p>${esc(here.id ? `${here.id} ${here.name}` : here.name)}. Every change saves by itself.</p><div class="slots">${b.list.map((s, i) => `<div class="slot${s === slot ? ' on' : ''}"><button data-b="open" data-i="${i}" aria-label="Open ${esc(s.n)}"><canvas></canvas><span><b>${esc(s.n)}</b><small>${M.partCount(s.d)} part${M.partCount(s.d) === 1 ? '' : 's'}${s === slot ? ', open now' : ''}${here.id && s.won ? `<em>${BADGE[s.won]}</em>` : ''}</small></span></button><button class="ic" data-b="name" data-i="${i}" aria-label="Rename ${esc(s.n)}">${ICON.pen}</button>${n > 1 ? `<button class="ic del" data-b="del" data-i="${i}" aria-label="Delete ${esc(s.n)}">${ICON.bin}</button>` : ''}</div>`).join('')}</div><div class="acts"><button data-b="copy">Copy this build</button><button class="big" data-b="new">New empty build</button></div>`);
  dlg.querySelectorAll('.slot canvas').forEach((c, i) => thumb(c, { design: b.list[i].d }));
}
dlg.addEventListener('click', e => {
  const x = e.target.closest('[data-b]'); if (!x) return; const b = Saves.box(here), i = +x.dataset.i, k = x.dataset.b, leave = s => { dlg.close(); if (mode === 'play') back({ s: 'build', key: here.key }); openSlot(s); look(false, false); };
  if (k === 'open') { Saves.pick(here, i); save(); leave(b.list[i]); return; }
  if (k === 'new' || k === 'copy') { const s = k === 'new' ? Saves.add(here) : Saves.add(here, slot.d, `${slot.n} copy`.slice(0, 30)); if (!s) { x.textContent = `${Saves.MOST} is the most. Delete one first.`; return; } save(); leave(s); toast(k === 'new' ? `${s.n} is empty and ready.` : `Now working on ${s.n}.`); return; }
  if (k === 'name') { const f = x.parentNode.querySelector('span b'); if (f.querySelector('input')) return; const line = x.parentNode; line.innerHTML = `<input maxlength="30" aria-label="Name" value="${esc(b.list[i].n)}"><button class="on" data-b="named" data-i="${i}">Save</button>`; line.querySelector('input').select(); return; }
  if (k === 'named') { b.list[i].n = x.parentNode.querySelector('input').value.trim().slice(0, 30) || b.list[i].n; save(); builds(); bar(); return; }
  if (k === 'del' && drop(x)) { const open4 = b.list[i] === slot; Saves.remove(here, i); if (open4) openSlot(Saves.current(here)); save(); builds(); bar(); }
});
dlg.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.slot input')) { e.preventDefault(); e.target.parentNode.querySelector('[data-b=named]').click(); } });
dlg.addEventListener('close', () => { if (free || dlg.open || demo || mode !== 'play' || !sim?.won) return; free = true; levers(); bar(); poke(); });
const SHUT = '<button class="shut" data-d="close" aria-label="Close">×</button>'; // stays in the corner while a long card scrolls
let first = null; // the button that has the focus when a card opens
let mine = false; // did this touch begin on the card? A finger still on a lever when the card opens must not press or close anything when it lifts
function open(html) { dlg.innerHTML = html; if (!dlg.open) { mine = false; dlg.showModal(); } if (mode === 'play') dlg.querySelector('.big')?.focus({ preventScroll: true }); first = document.activeElement; }
dlg.addEventListener('click', async e => { const b = e.target.closest('[data-d]'); if (b) { const k = b.dataset.d; if (k === 'copy') { if (!await dact.copy()) dlg.close(); return; } dlg.close(); dact[k](b); } else if (e.target === dlg) { const r = dlg.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close(); } });
function menu() {
  const it = (k, s, x) => `<button data-d="${k}">${s}<small>${x}</small></button>`, custom = here.kind === 'mine' || here.kind === 'friends';
  open(`${SHUT}<h2>${esc(here.name)}${here.tier ? `, ${TIER[here.tier]}` : ''}</h2><p>${esc(here.job)} ${esc(here.tier ? '' : level.tip)} ${esc(M.ruleText(level))}</p><div class="list">${it('builds', 'Your builds', 'Keep several machines and swap.')}${id ? it('watch', 'Watch it solved', 'Plays a machine that beats this level.') + it('example', 'Load that machine', 'Opens as a new build.') : ''}${it('share', 'Share this machine', 'A link with the machine inside.')}${custom ? it('sharelevel', 'Share this level', 'A link with the level inside.') : ''}${here.kind === 'mine' ? it('edit', 'Edit this level', 'Back to the level editor.') : here.kind === 'friends' || id ? it('remix', 'Make my own version', 'Copies this level to the editor.') : ''}${it('clear', 'Clear everything', 'You can undo it.')}<button data-d="full">Full screen on or off</button><button data-d="keys" class="pc">Keyboard shortcuts<small>All keys at a glance.</small></button></div>`);
}
const link = async (tag, x) => `${location.origin}${location.pathname}#${tag}.${await pack(typeof x === 'string' ? x : JSON.stringify(x))}`;
const offerLink = (title, text, url, name) => open(`<h2>${title}</h2><p>${text}</p><input readonly aria-label="Link" value="${esc(url)}"><div class="acts"><button data-d="close">Close</button>${navigator.share ? `<button data-d="send" data-name="${esc(name)}">Send</button>` : ''}<button class="big" data-d="copy">Copy link</button></div>`);
async function share() {
  if (!ed.d.parts.length) { toast('Build something first.'); return; } const own = here.d && { l: here.d, d: ed.d, ...(here.rec.by ? { by: here.rec.by } : {}) };
  try { offerLink('Share this machine', own ? 'Opens this level with your machine ready to play.' : `Opens ${id ? `level ${id}${here.tier ? ` on ${TIER[here.tier]}` : ''}` : 'the Workshop'} with your machine ready to play.`, own ? await link('L', own) : await link(here.key, ed.last), here.name); } catch (e) { console.warn(e); toast('This browser is too old to make share links.'); }
}
async function shareLevel(p) { const t = problems(p.d); if (t.length) { toast(t[0], 3600); return; } try { offerLink(`Share ${esc(p.name)}`, p.rec.by ? `The whole level travels in this link. It says you beat it in ${(+p.rec.by).toFixed(1)} seconds.`.replace('you beat it', p.kind === 'mine' ? 'you beat it' : 'its maker beat it') : 'The whole level travels in this link. Nobody has proved yet that it can be beaten, and the link says so.', await link('L', { l: p.d, ...(p.rec.by ? { by: p.rec.by } : {}) }), p.name); } catch (e) { console.warn(e); toast('This browser is too old to make share links.'); } }

// ---------- one loop for everything ----------
const NONE = M.emptyDesign();
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (t - lastT) / 1000); lastT = t; if (mode === 'map' || mode === 'haul') return;
  if (glide) { const k = Math.min(1, (performance.now() - glide.t) / 420), s = k * k * (3 - 2 * k); [view.x, view.y, view.z] = glide.from.map((a, i) => a + (glide.to[i] - a) * s); if (k === 1) glide = null; dirty = true; }
  if (sim && !(sim.won && (dlg.open || demo)) && !(dlg.open && (haul.run || dlg.querySelector('.keys')))) {
    acc += dt; let n = 0; while (acc >= 1 / HZ && n++ < 12) { if (demo) demo.play(sim, steps); else for (let i = 0; i < 4; i++) sim.levers[i] = lever[i]; haul.run ? haul.run.step() : sim.step(); steps++; acc -= 1 / HZ; if (sim.won && !ended) break; } if (n >= 12) acc = 0; if (demo) for (const l of used()) setLever(l, sim.levers[l]); dirty = true;
    loads(); if (sim.stopped && !demo && !store.stopTold) { store.stopTold = true; toast('Plates on the same layer stop each other. To let one swing past, select it and give it another layer.', 6000); save(true); } if (haul.run) haul.tick(dt, lever.some(Boolean)); else if (!sim.won) { $('#clock').textContent = sim.t.toFixed(1); $('#tally').textContent = tally(); if (sim.slid && !slidTold && !demo) { slidTold = true; toast('Your machine is sliding, not the cargo. Brace it with motor wheels, more weight or rubber.', 5000); }
      if (!tornTold && !demo && sim.magnets.some(m => m.drops)) { tornTold = true; toast('The load tore off the magnet. A bigger magnet holds more. Lifting slowly helps too.', 4500); } }
    if (sim.won && !ended) { ended = true; finish(); } else if (sim.lost && !ended) { ended = true; lost(); }
  }
  if (!dirty) return; dirty = false;
  if (mode === 'make') { level = mk.level(); draw(view, { level, design: NONE, sim: null, held: false, sel: null, grid: true, over: (g, px) => mk.overlay(g, px) }); return; }
  draw(view, { level, design: machine(), sim, held: sim?.held > 0, calm: calm.matches, sel: mode === 'build' ? ed.sel : null, bad: mode === 'build' ? ed.bad : null, grid: mode === 'build' || !sim, flash, ...(isRoad() ? { back: haul.back, under: haul.under } : {}), over: isRoad() ? (g, px) => { haul.over(g, px); if (mode === 'build') ed.overlay(g, px); } : mode === 'build' ? (g, px) => ed.overlay(g, px) : null });
}
window.game = { haul, ed, mk, view, get key() { return here?.key; }, get slot() { return slot; }, levelOf, pack, M, get sim() { return sim; }, get mode() { return mode; }, get id() { return id; }, setLever, LEVELS, store, save, sync }; // for the automatic tests
Factory().then(b => { B = b; fromHash().then(() => sync.start()); requestAnimationFrame(frame); document.fonts?.ready.then(poke); }, () => { document.body.insertAdjacentHTML('beforeend', '<div id="load"><p>The physics engine did not load. Check the connection and reload the page.</p></div>'); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
