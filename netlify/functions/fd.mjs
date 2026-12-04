// Liga Portugal ao vivo a partir da football-data.org (plano grátis: 10 pedidos/minuto).
// A resposta fica em cache na CDN do Netlify durante 30 minutos, por isso a API só é chamada
// poucas vezes por hora, seja qual for o número de visitantes.
// O token fica na variável de ambiente FOOTBALL_DATA_TOKEN (definições do Netlify), nunca no código.
const API = 'https://api.football-data.org/v4';

export default async () => {
  const token = process.env.FOOTBALL_DATA_TOKEN;
  const headers = { 'Content-Type': 'application/json; charset=utf-8' };
  if (!token) {
    return new Response(JSON.stringify({ ok: false, error: 'FOOTBALL_DATA_TOKEN em falta' }), { status: 200, headers: { ...headers, 'Cache-Control': 'no-store' } });
  }
  const get = async (path) => {
    const r = await fetch(API + path, { headers: { 'X-Auth-Token': token } });
    if (!r.ok) throw new Error(path + ' -> ' + r.status);
    return r.json();
  };
  try {
    const [standings, teams, matches] = await Promise.all([
      get('/competitions/PPL/standings'),
      get('/competitions/PPL/teams'),
      get('/competitions/PPL/matches')
    ]);
    const total = (standings.standings || []).find((s) => s.type === 'TOTAL') || (standings.standings || [])[0] || { table: [] };
    const out = {
      ok: true,
      updated: new Date().toISOString(),
      matchday: standings.season ? standings.season.currentMatchday : null,
      table: total.table.map((r) => ({
        position: r.position, name: r.team.name, shortName: r.team.shortName, crest: r.team.crest,
        played: r.playedGames, won: r.won, draw: r.draw, lost: r.lost, gf: r.goalsFor, ga: r.goalsAgainst, gd: r.goalDifference, points: r.points
      })),
      teams: (teams.teams || []).map((t) => ({ name: t.name, shortName: t.shortName, tla: t.tla, crest: t.crest })),
      matches: (matches.matches || []).map((m) => ({
        utcDate: m.utcDate, matchday: m.matchday, status: m.status,
        home: m.homeTeam.shortName || m.homeTeam.name, away: m.awayTeam.shortName || m.awayTeam.name,
        score: m.score && m.score.fullTime ? [m.score.fullTime.home, m.score.fullTime.away] : null
      }))
    };
    return new Response(JSON.stringify(out), {
      status: 200,
      headers: { ...headers, 'Cache-Control': 'public, max-age=300', 'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=1800, stale-while-revalidate=86400' }
    });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e.message || e) }), { status: 200, headers: { ...headers, 'Cache-Control': 'no-store' } });
  }
};

export const config = { path: '/api/fd' };
