// /api/fixtures — calendário de todas as ligas do site, de 3 dias atrás a 7 dias à frente (cache de 5 minutos; 45 segundos com jogos a decorrer)
// Se a football-data falhar (limite de pedidos, erro), tenta um intervalo mais curto e, em último caso, devolve a última versão boa (até 2 dias).
import { JSON_H, CACHE_VER, fdGet, kvGet, kvPut } from '../../lib/cf-shared.js';
const COMPS = 'PPL,PL,PD,SA,BL1,FL1,CL,DED,ELC,BSA';
const day = (d) => d.toISOString().slice(0, 10);
const LIVE = ['IN_PLAY', 'PAUSED', 'LIVE'];
const compact = (m) => ({
  id: m.id, c: m.competition ? m.competition.code : '', cn: m.competition ? m.competition.name : '', stage: m.stage || '', group: m.group || '', md: m.matchday, utcDate: m.utcDate, status: m.status,
  minute: m.minute != null ? m.minute : null, injuryTime: m.injuryTime || null,
  home: m.homeTeam.shortName || m.homeTeam.name, away: m.awayTeam.shortName || m.awayTeam.name, homeName: m.homeTeam.name, awayName: m.awayTeam.name, hid: m.homeTeam.id, aid: m.awayTeam.id,
  hc: m.homeTeam.crest || '', ac: m.awayTeam.crest || '',
  score: m.score && m.score.fullTime && m.score.fullTime.home != null ? [m.score.fullTime.home, m.score.fullTime.away] : null,
  ht: m.score && m.score.halfTime && m.score.halfTime.home != null ? [m.score.halfTime.home, m.score.halfTime.away] : null
});
export async function onRequestGet(context) {
  const token = context.env.FOOTBALL_DATA_TOKEN;
  if (!token) return new Response(JSON.stringify({ ok: false, error: 'FOOTBALL_DATA_TOKEN em falta' }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  const origin = new URL(context.request.url).origin, cache = caches.default;
  const key = new Request(origin + '/api/fixtures?v=' + CACHE_VER), staleKey = new Request(origin + '/api/fixtures-stale?v=' + CACHE_VER);
  const hit = await cache.match(key);
  if (hit) return hit;
  const now = new Date();
  let d = null, err = '';
  for (const [back, fwd] of [[3, 7], [2, 5], [1, 3]]) {
    try { d = await fdGet(token, '/matches?competitions=' + COMPS + '&dateFrom=' + day(new Date(now.getTime() - back * 864e5)) + '&dateTo=' + day(new Date(now.getTime() + fwd * 864e5))); break; }
    catch (e) { err = String(e.message || e); }
  }
  if (!d) {
    const stale = await cache.match(staleKey);
    let b = stale ? await stale.json() : await kvGet(context.env, 'fixtures_last');
    if (b && b.ok) { b.stale = true; b.error = err; const r0 = new Response(JSON.stringify(b), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=60' } }); context.waitUntil(cache.put(key, r0.clone())); return r0; }
    const r1 = new Response(JSON.stringify({ ok: false, error: err }), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=30' } });
    context.waitUntil(cache.put(key, r1.clone()));
    return r1;
  }
  const ms = (d.matches || []).map(compact);
  const anyLive = ms.some((m) => LIVE.includes(m.status));
  const txt = JSON.stringify({ ok: true, updated: now.toISOString(), today: day(now), matches: ms });
  const res = new Response(txt, { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=' + (anyLive ? 45 : 300) } });
  context.waitUntil(cache.put(key, res.clone()));
  context.waitUntil(kvPut(context.env, 'fixtures_last', JSON.parse(txt)));
  context.waitUntil(cache.put(staleKey, new Response(txt, { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=172800' } })));
  return res;
}
