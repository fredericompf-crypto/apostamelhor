// /api/fd — classificação, jogos e emblemas da Liga Portugal (cache de 30 minutos)
import { API, JSON_H, cached } from '../../lib/cf-shared.js';

export async function onRequestGet(context) {
  const token = context.env.FOOTBALL_DATA_TOKEN;
  if (!token) return new Response(JSON.stringify({ ok: false, error: 'FOOTBALL_DATA_TOKEN em falta' }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  return cached(context, 1800, async () => {
    const get = async (p) => { const r = await fetch(API + p, { headers: { 'X-Auth-Token': token } }); if (!r.ok) throw new Error(p + ' -> ' + r.status); return r.json(); };
    try {
      const [standings, teams, matches] = await Promise.all([get('/competitions/PPL/standings'), get('/competitions/PPL/teams'), get('/competitions/PPL/matches')]);
      const total = (standings.standings || []).find((s) => s.type === 'TOTAL') || (standings.standings || [])[0] || { table: [] };
      return { ok: true, body: {
        ok: true, updated: new Date().toISOString(), matchday: standings.season ? standings.season.currentMatchday : null,
        table: total.table.map((r) => ({ position: r.position, name: r.team.name, shortName: r.team.shortName, crest: r.team.crest, played: r.playedGames, won: r.won, draw: r.draw, lost: r.lost, gf: r.goalsFor, ga: r.goalsAgainst, gd: r.goalDifference, points: r.points })),
        teams: (teams.teams || []).map((t) => ({ name: t.name, shortName: t.shortName, tla: t.tla, crest: t.crest })),
        matches: (matches.matches || []).map((m) => ({ utcDate: m.utcDate, matchday: m.matchday, status: m.status, home: m.homeTeam.shortName || m.homeTeam.name, away: m.awayTeam.shortName || m.awayTeam.name, score: m.score && m.score.fullTime ? [m.score.fullTime.home, m.score.fullTime.away] : null }))
      } };
    } catch (e) { return { ok: false, body: { ok: false, error: String(e.message || e) } }; }
  });
}
