// /api/af/standings?id=2&season=2026 — classificação de uma competição (API-Football). Cache 1 h.
// Nas fases de liga (Champions, Liga Europa, Conferência) é uma tabela única com todas as equipas.
import { afGet, noKey, cachedJSON } from '../../../lib/af.js';
export async function onRequestGet(context) {
  if (!context.env.API_FOOTBALL_KEY) return noKey();
  const u = new URL(context.request.url), id = u.searchParams.get('id') || '', season = u.searchParams.get('season') || '';
  if (!/^\d{1,6}$/.test(id) || !/^\d{4}$/.test(season)) return new Response(JSON.stringify({ ok: false, error: 'parâmetros inválidos' }), { status: 400 });
  return cachedJSON(context, '/api/af/standings/' + id + '/' + season + '?v=1', 3600, async () => {
    const r = await afGet(context.env, '/standings?league=' + id + '&season=' + season, { noRetry: true });
    const L = (r.response || [])[0];
    const groups = L && L.league && L.league.standings ? L.league.standings : [];
    return { ok: true, id: +id, season: +season, name: L ? L.league.name : '', groups: groups.map((g) => g.map((t) => ({ rank: t.rank, team: t.team.name, logo: t.team.logo, played: t.all.played, gd: t.goalsDiff, points: t.points, form: t.form || '', group: t.group || '', desc: t.description || '' }))) };
  });
}
