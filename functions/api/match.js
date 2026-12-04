// /api/match?id=123 — ficha completa de um jogo (plano Deep Data): golos, cartões, substituições, onzes, árbitro, estádio
import { JSON_H, CACHE_VER, fdGet, events } from '../../lib/cf-shared.js';

const pl = (p) => ({ n: p.name || '', pos: p.position || '', sh: p.shirtNumber != null ? p.shirtNumber : null });
const side = (t) => ({
  name: t.name, short: t.shortName || t.name, crest: t.crest || '', formation: t.formation || '', coach: t.coach && t.coach.name ? t.coach.name : '',
  lineup: (t.lineup || []).map(pl), bench: (t.bench || []).map(pl)
});

export async function onRequestGet(context) {
  const token = context.env.FOOTBALL_DATA_TOKEN;
  const id = (new URL(context.request.url).searchParams.get('id') || '').replace(/\D/g, '');
  if (!id) return new Response(JSON.stringify({ ok: false, error: 'id em falta' }), { status: 400, headers: JSON_H });
  if (!token) return new Response(JSON.stringify({ ok: false, error: 'FOOTBALL_DATA_TOKEN em falta' }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  const cache = caches.default;
  const key = new Request(new URL(context.request.url).origin + '/api/match/' + id + '?v=' + CACHE_VER);
  const hit = await cache.match(key);
  if (hit) return hit;
  try {
    const m = await fdGet(token, '/matches/' + id);
    const hid = m.homeTeam && m.homeTeam.id, s = (t) => (t && t.id === hid ? 0 : 1);
    const ev = events(m);
    const body = {
      ok: true, id: m.id, status: m.status, minute: m.minute != null ? m.minute : null, injuryTime: m.injuryTime || null,
      utcDate: m.utcDate, matchday: m.matchday, competition: m.competition ? m.competition.name : '', venue: m.venue || '', attendance: m.attendance || null,
      referee: (m.referees || []).filter((r) => !r.type || r.type === 'REFEREE').map((r) => r.name)[0] || '',
      score: m.score ? { ft: [m.score.fullTime.home, m.score.fullTime.away], ht: m.score.halfTime ? [m.score.halfTime.home, m.score.halfTime.away] : null, winner: m.score.winner, duration: m.score.duration } : null,
      home: side(m.homeTeam || {}), away: side(m.awayTeam || {}),
      goals: ev.goals, cards: ev.cards,
      subs: (m.substitutions || []).map((x) => [x.minute, s(x.team), x.playerOut ? x.playerOut.name : '', x.playerIn ? x.playerIn.name : ''])
    };
    const live = ['IN_PLAY', 'PAUSED', 'LIVE'].includes(m.status), done = m.status === 'FINISHED';
    const ttl = live ? 45 : done ? 86400 : 900;
    const res = new Response(JSON.stringify(body), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=' + ttl } });
    context.waitUntil(cache.put(key, res.clone()));
    return res;
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e.message || e) }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  }
}
