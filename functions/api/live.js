// /api/live — jogos de hoje nas ligas do site, com resultado em direto (plano com livescores), cache de 30 segundos
import { JSON_H, CACHE_VER, fdGet, events } from '../../lib/cf-shared.js';
const COMPS = 'PPL,PL,PD,SA,BL1,FL1,CL,DED,ELC,BSA';

export async function onRequestGet(context) {
  const token = context.env.FOOTBALL_DATA_TOKEN;
  if (!token) return new Response(JSON.stringify({ ok: false, error: 'FOOTBALL_DATA_TOKEN em falta' }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  const cache = caches.default;
  const key = new Request(new URL(context.request.url).origin + '/api/live?v=' + CACHE_VER);
  const hit = await cache.match(key);
  if (hit) return hit;
  try {
    const d = await fdGet(token, '/matches?competitions=' + COMPS, { 'X-Unfold-Goals': 'true', 'X-Unfold-Bookings': 'true' });
    const body = { ok: true, updated: new Date().toISOString(), matches: (d.matches || []).map((m) => ({
      id: m.id, c: m.competition ? m.competition.code : '', status: m.status, minute: m.minute != null ? m.minute : null, injuryTime: m.injuryTime || null, utcDate: m.utcDate,
      home: m.homeTeam.shortName || m.homeTeam.name, away: m.awayTeam.shortName || m.awayTeam.name, homeName: m.homeTeam.name, awayName: m.awayTeam.name,
      score: m.score && m.score.fullTime ? [m.score.fullTime.home, m.score.fullTime.away] : null, ht: m.score && m.score.halfTime ? [m.score.halfTime.home, m.score.halfTime.away] : null,
      ev: events(m)
    })) };
    const res = new Response(JSON.stringify(body), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=30' } });
    context.waitUntil(cache.put(key, res.clone()));
    return res;
  } catch (e) {
    const r1 = new Response(JSON.stringify({ ok: false, error: String(e.message || e) }), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=30' } });
    context.waitUntil(cache.put(key, r1.clone()));
    return r1;
  }
}
