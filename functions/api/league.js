// /api/league?c=PL — resultados, classificação e marcadores de uma liga do plano grátis (cache de 30 minutos)
import { JSON_H, CACHE_VER, events, fdGet } from '../../lib/cf-shared.js';
const OK = ['PPL', 'PL', 'PD', 'SA', 'BL1', 'FL1', 'DED', 'ELC', 'BSA'];

export async function onRequestGet(context) {
  const token = context.env.FOOTBALL_DATA_TOKEN;
  const c = (new URL(context.request.url).searchParams.get('c') || '').toUpperCase();
  if (!OK.includes(c)) return new Response(JSON.stringify({ ok: false, error: 'competição inválida' }), { status: 400, headers: JSON_H });
  if (!token) return new Response(JSON.stringify({ ok: false, error: 'FOOTBALL_DATA_TOKEN em falta' }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  const cache = caches.default;
  const key = new Request(new URL(context.request.url).origin + '/api/league/' + c + '?v=' + CACHE_VER + 'r');
  const hit = await cache.match(key);
  if (hit) return hit;
  const get = (p, h) => fdGet(token, p, h);
  try {
    const [standings, matches, scorers] = await Promise.all([
      get('/competitions/' + c + '/standings'), get('/competitions/' + c + '/matches?status=FINISHED', { 'X-Unfold-Goals': 'true', 'X-Unfold-Bookings': 'true' }), get('/competitions/' + c + '/scorers?limit=30').catch(() => ({ scorers: [] }))
    ]);
    const total = (standings.standings || []).find((s) => s.type === 'TOTAL') || (standings.standings || [])[0] || { table: [] };
    const body = {
      ok: true, c, updated: new Date().toISOString(), matchday: standings.season ? standings.season.currentMatchday : null,
      table: total.table.map((r) => ({ name: r.team.name, shortName: r.team.shortName, crest: r.team.crest, played: r.playedGames, won: r.won, draw: r.draw, lost: r.lost, gd: r.goalDifference, points: r.points })),
      matches: (matches.matches || []).filter((m) => m.score && m.score.fullTime && m.score.fullTime.home != null).map((m) => [m.matchday, m.homeTeam.shortName || m.homeTeam.name, m.awayTeam.shortName || m.awayTeam.name, m.score.fullTime.home, m.score.fullTime.away, m.score.halfTime ? m.score.halfTime.home : null, m.score.halfTime ? m.score.halfTime.away : null, m.homeTeam.name, m.awayTeam.name, m.id, events(m).goals, events(m).cards, ((m.referees || []).find((r) => !r.type || r.type === 'REFEREE') || {}).name || '']),
      scorers: (scorers.scorers || []).map((x) => [x.player.name, x.team.shortName || x.team.name, x.playedMatches, x.goals, x.assists || 0, x.penalties || 0, x.team.name])
    };
    const res = new Response(JSON.stringify(body), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=1800' } });
    context.waitUntil(cache.put(key, res.clone()));
    return res;
  } catch (e) {
    const r1 = new Response(JSON.stringify({ ok: false, error: String(e.message || e) }), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=90' } });
    context.waitUntil(cache.put(key, r1.clone()));
    return r1;
  }
}
