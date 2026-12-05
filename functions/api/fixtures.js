// /api/fixtures — calendário de todas as ligas do site, de 3 dias atrás a 7 dias à frente (cache de 5 minutos; 45 segundos com jogos a decorrer)
import { JSON_H, CACHE_VER, fdGet } from '../../lib/cf-shared.js';
const COMPS = 'PPL,PL,PD,SA,BL1,FL1,CL,DED,ELC,BSA';
const day = (d) => d.toISOString().slice(0, 10);

export async function onRequestGet(context) {
  const token = context.env.FOOTBALL_DATA_TOKEN;
  if (!token) return new Response(JSON.stringify({ ok: false, error: 'FOOTBALL_DATA_TOKEN em falta' }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  const cache = caches.default;
  const key = new Request(new URL(context.request.url).origin + '/api/fixtures?v=' + CACHE_VER);
  const hit = await cache.match(key);
  if (hit) return hit;
  try {
    const now = new Date(), from = new Date(now.getTime() - 3 * 864e5), to = new Date(now.getTime() + 7 * 864e5);
    const d = await fdGet(token, '/matches?competitions=' + COMPS + '&dateFrom=' + day(from) + '&dateTo=' + day(to));
    const LIVE = ['IN_PLAY', 'PAUSED', 'LIVE'];
    const ms = (d.matches || []).map((m) => ({
      id: m.id, c: m.competition ? m.competition.code : '', cn: m.competition ? m.competition.name : '', stage: m.stage || '', group: m.group || '', md: m.matchday, utcDate: m.utcDate, status: m.status,
      minute: m.minute != null ? m.minute : null, injuryTime: m.injuryTime || null,
      home: m.homeTeam.shortName || m.homeTeam.name, away: m.awayTeam.shortName || m.awayTeam.name, homeName: m.homeTeam.name, awayName: m.awayTeam.name, hid: m.homeTeam.id, aid: m.awayTeam.id,
      hc: m.homeTeam.crest || '', ac: m.awayTeam.crest || '',
      score: m.score && m.score.fullTime && m.score.fullTime.home != null ? [m.score.fullTime.home, m.score.fullTime.away] : null,
      ht: m.score && m.score.halfTime && m.score.halfTime.home != null ? [m.score.halfTime.home, m.score.halfTime.away] : null
    }));
    const anyLive = ms.some((m) => LIVE.includes(m.status));
    const body = { ok: true, updated: now.toISOString(), today: day(now), matches: ms };
    const res = new Response(JSON.stringify(body), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=' + (anyLive ? 45 : 300) } });
    context.waitUntil(cache.put(key, res.clone()));
    return res;
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e.message || e) }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  }
}
