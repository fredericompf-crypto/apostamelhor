// /api/fd — classificação, jogos e emblemas da Liga Portugal (cache de 30 minutos)
import { API, JSON_H, cached, events } from '../../lib/cf-shared.js';

export async function onRequestGet(context) {
  const token = context.env.FOOTBALL_DATA_TOKEN;
  if (!token) return new Response(JSON.stringify({ ok: false, error: 'FOOTBALL_DATA_TOKEN em falta' }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  return cached(context, 600, async () => {
    const get = async (p, h) => { const r = await fetch(API + p, { headers: { 'X-Auth-Token': token, ...(h || {}) } }); if (!r.ok) throw new Error(p + ' -> ' + r.status); return r.json(); };
    try {
      const [standings, teams, matches, scorers] = await Promise.all([get('/competitions/PPL/standings'), get('/competitions/PPL/teams'), get('/competitions/PPL/matches', { 'X-Unfold-Goals': 'true', 'X-Unfold-Bookings': 'true' }), get('/competitions/PPL/scorers?limit=30').catch(() => ({ scorers: [] }))]);
      const tbl = (t) => ((standings.standings || []).find((s) => s.type === t) || { table: [] }).table.map((r) => ({ shortName: r.team.shortName, name: r.team.name, played: r.playedGames, won: r.won, draw: r.draw, lost: r.lost, gf: r.goalsFor, ga: r.goalsAgainst, points: r.points }));
      const total = (standings.standings || []).find((s) => s.type === 'TOTAL') || (standings.standings || [])[0] || { table: [] };
      return { ok: true, body: {
        ok: true, updated: new Date().toISOString(), matchday: standings.season ? standings.season.currentMatchday : null,
        table: total.table.map((r) => ({ position: r.position, name: r.team.name, shortName: r.team.shortName, crest: r.team.crest, played: r.playedGames, won: r.won, draw: r.draw, lost: r.lost, gf: r.goalsFor, ga: r.goalsAgainst, gd: r.goalDifference, points: r.points })),
        teams: (teams.teams || []).map((t) => ({ name: t.name, shortName: t.shortName, tla: t.tla, crest: t.crest })),
        matches: (matches.matches || []).map((m) => ({ id: m.id, ev: events(m), minute: m.minute != null ? m.minute : null, utcDate: m.utcDate, matchday: m.matchday, status: m.status, home: m.homeTeam.shortName || m.homeTeam.name, away: m.awayTeam.shortName || m.awayTeam.name, score: m.score && m.score.fullTime ? [m.score.fullTime.home, m.score.fullTime.away] : null, ht: m.score && m.score.halfTime ? [m.score.halfTime.home, m.score.halfTime.away] : null })),
        home: tbl('HOME'), away: tbl('AWAY'),
        scorers: (scorers.scorers || []).map((x) => ({ name: x.player.name, team: x.team.shortName || x.team.name, played: x.playedMatches, goals: x.goals, assists: x.assists, penalties: x.penalties }))
      } };
    } catch (e) { return { ok: false, body: { ok: false, error: String(e.message || e) } }; }
  });
}
