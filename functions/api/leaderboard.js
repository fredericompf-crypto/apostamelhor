// GET /api/leaderboard — ranking real dos utilizadores registados (por XP), cache de 60 segundos
import { JSON_H } from '../../lib/cf-shared.js';
import { KVof } from '../../lib/auth.js';
import { weekKey } from '../../lib/week.js';
import { fixturesIndex, settle, weekPoints } from '../../lib/contest.js';
export async function onRequestGet(context) {
  const KV = KVof(context.env);
  if (!KV) return new Response(JSON.stringify({ ok: true, rows: [] }), { headers: JSON_H });
  const cache = caches.default, key = new Request(new URL(context.request.url).origin + '/api/leaderboard?v=4');
  const hit = await cache.match(key); if (hit) return hit;
  const rows = []; let cursor;
  do { const l = await KV.list({ prefix: 'lb:', cursor }); cursor = l.list_complete ? null : l.cursor; for (const k of l.keys) { const r = await KV.get(k.name, 'json'); if (r) rows.push(r); } } while (cursor && rows.length < 2000);
  rows.sort((a, b) => b.xp - a.xp);
  // Ranking da semana (prémio): só pontos de prognósticos guardados antes dos jogos e acertados no servidor
  const wk = weekKey(), idx = await fixturesIndex(context.env), week = [];
  let c2;
  do { const l = await KV.list({ prefix: 'picks:', cursor: c2 }); c2 = l.list_complete ? null : l.cursor;
    for (const k of l.keys) { const d = await KV.get(k.name, 'json'); if (!d) continue; if (settle(d, idx)) context.waitUntil(KV.put(k.name, JSON.stringify(d))); const w = weekPoints(d, wk); if (w.n) week.push({ name: d.name || 'Apostador', pts: w.pts, n: w.n, hits: w.hits }); }
  } while (c2 && week.length < 5000);
  week.sort((a, b) => b.pts - a.pts || b.hits - a.hits);
  const res = new Response(JSON.stringify({ ok: true, total: rows.length, rows: rows.slice(0, 50).map((r) => ({ name: r.name, xp: r.xp, streak: r.streak, picks: r.picks })), bank: rows.filter((r) => r.bank != null && (r.nb || 0) >= 3).sort((a, b) => b.bank - a.bank).slice(0, 10).map((r) => ({ name: r.name, bank: r.bank, nb: r.nb })), wk, week: week.slice(0, 20) }), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=60' } });
  context.waitUntil(cache.put(key, res.clone()));
  return res;
}
