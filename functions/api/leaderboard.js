// GET /api/leaderboard — ranking real dos utilizadores registados (por XP), cache de 60 segundos
import { JSON_H } from '../../lib/cf-shared.js';
import { KVof } from '../../lib/auth.js';
import { weekKey } from '../../lib/week.js';
export async function onRequestGet(context) {
  const KV = KVof(context.env);
  if (!KV) return new Response(JSON.stringify({ ok: true, rows: [] }), { headers: JSON_H });
  const cache = caches.default, key = new Request(new URL(context.request.url).origin + '/api/leaderboard?v=2');
  const hit = await cache.match(key); if (hit) return hit;
  const rows = []; let cursor;
  do { const l = await KV.list({ prefix: 'lb:', cursor }); cursor = l.list_complete ? null : l.cursor; for (const k of l.keys) { const r = await KV.get(k.name, 'json'); if (r) rows.push(r); } } while (cursor && rows.length < 2000);
  rows.sort((a, b) => b.xp - a.xp);
  const res = new Response(JSON.stringify({ ok: true, total: rows.length, rows: rows.slice(0, 50).map((r) => ({ name: r.name, xp: r.xp, streak: r.streak, picks: r.picks })), wk: weekKey(), week: rows.filter((r) => r.wk === weekKey() && r.week > 0).sort((a, b) => b.week - a.week).slice(0, 20).map((r) => ({ name: r.name, pts: r.week })) }), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=60' } });
  context.waitUntil(cache.put(key, res.clone()));
  return res;
}
