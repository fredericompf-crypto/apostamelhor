// /api/af/league?id=95&season=2026 — resultados de todos os jogos terminados da época numa liga da API-Football
// (1 pedido; cache 6 h). Serve para o modelo de previsão do apostamelhor funcionar em qualquer liga.
import { afGet, noKey, cachedJSON } from '../../../lib/af.js';
export async function onRequestGet(context) {
  if (!context.env.API_FOOTBALL_KEY) return noKey();
  const u = new URL(context.request.url), id = u.searchParams.get('id') || '', season = u.searchParams.get('season') || '';
  if (!/^\d{1,6}$/.test(id) || !/^\d{4}$/.test(season)) return new Response(JSON.stringify({ ok: false, error: 'parâmetros inválidos' }), { status: 400 });
  return cachedJSON(context, '/api/af/league/' + id + '/' + season + '?v=1', 21600, async () => {
    const r = await afGet(context.env, '/fixtures?league=' + id + '&season=' + season + '&status=FT-AET-PEN', { noRetry: true });
    // [data, casa, fora, golos casa, golos fora] — resultado aos 90 minutos
    const g = (r.response || []).map((x) => { const ft = x.score && x.score.fulltime && x.score.fulltime.home != null ? x.score.fulltime : x.goals; return [x.fixture.date.slice(0, 10), x.teams.home.name, x.teams.away.name, ft.home, ft.away]; })
      .filter((z) => z[3] != null && z[4] != null).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    return { ok: true, id: +id, season: +season, n: g.length, g };
  });
}
