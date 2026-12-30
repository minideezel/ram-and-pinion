// The store behind Sync: a Cloudflare Worker with one table. It keeps one sealed text per sync code and a number that goes up with every change.
// It never sees the code or what is in the text: the game seals everything before sending (game/js/sync.js), and only a fingerprint of the name it sends is kept.
//   GET ?have=7      200 { rev, data }   204 nothing newer than 7   404 no such save
//   PUT ?was=7       200 { rev }         409 { rev, data } somebody was faster   404 deleted meanwhile      was=0 makes a new one
//   DELETE           204
// Which save: Authorization: Bearer <43 characters>.
export const MOST = 600_000, NEW = 100; // characters in one save, new saves a day from everybody together
export default {
  async fetch(req, env) {
    const from = req.headers.get('Origin') || '', near = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(from), H = { 'Access-Control-Allow-Origin': near ? from : env.HOME, Vary: 'Origin', 'Cache-Control': 'no-store' };
    const say = (status, body) => new Response(body ? JSON.stringify(body) : null, { status, headers: body ? { ...H, 'Content-Type': 'application/json' } : H });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...H, 'Access-Control-Allow-Methods': 'GET, PUT, DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' } });
    const name = /^Bearer ([\w-]{43})$/.exec(req.headers.get('Authorization') || '')?.[1]; if (!name) return say(401, { error: 'no code' });
    const id = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(name)))].map(b => b.toString(16).padStart(2, '0')).join('');
    const q = new URL(req.url).searchParams, num = k => { const n = Number(q.get(k) ?? 0); return Number.isSafeInteger(n) && n >= 0 ? n : 0; }, look = () => env.DB.prepare('SELECT rev, data FROM saves WHERE id = ?').bind(id).first();
    if (req.method === 'GET') { const r = await look(); return !r ? say(404, { error: 'no such save' }) : r.rev === num('have') ? say(204) : say(200, r); }
    if (req.method === 'DELETE') { await env.DB.prepare('DELETE FROM saves WHERE id = ?').bind(id).run(); return say(204); }
    if (req.method !== 'PUT') return say(405, { error: 'no' });
    if (Number(req.headers.get('Content-Length')) > MOST) return say(413, { error: 'too big' }); const data = await req.text(), was = num('was'), t = Date.now(); if (data.length > MOST) return say(413, { error: 'too big' }); if (data.length < 20 || !/^[\w-]+$/.test(data)) return say(400, { error: 'not a save' });
    if (!was) {
      const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM saves WHERE made > ?').bind(t - 86_400_000).first(); if (n >= NEW) return say(429, { error: 'too many new saves today' });
      const r = await env.DB.prepare('INSERT INTO saves (id, rev, data, made, at) VALUES (?, 1, ?, ?, ?) ON CONFLICT (id) DO NOTHING').bind(id, data, t, t).run(); return r.meta.changes ? say(200, { rev: 1 }) : say(409, await look());
    }
    const r = await env.DB.prepare('UPDATE saves SET rev = rev + 1, data = ?, at = ? WHERE id = ? AND rev = ?').bind(data, t, id, was).run(); if (r.meta.changes) return say(200, { rev: was + 1 });
    const now = await look(); return now ? say(409, now) : say(404, { error: 'no such save' });
  },
};
