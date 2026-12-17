// /api/tips/preview?d=AAAA-MM-DD — calcula no servidor as Apostas do dia (método de valor) para esse dia,
// com as odds já guardadas e os resultados da época de cada liga. Não publica nada: só mostra.
import { JSON_H, kvGet } from '../../../lib/cf-shared.js';
import { LG, season } from '../odds-all.js';
import { leagueResults, buildModel, predict, pickGame } from '../../../lib/valuepicks.js';
import { cachedJSON } from '../../../lib/af.js';
const LGNAME = { 94: 'Liga Portugal', 39: 'Premier League', 140: 'LaLiga', 135: 'Serie A', 78: 'Bundesliga', 61: 'Ligue 1', 2: 'Liga dos Campeões', 88: 'Eredivisie', 40: 'Championship', 71: 'Brasileirão', 3: 'Liga Europa', 848: 'Liga Conferência', 95: 'Liga 2', 96: 'Taça de Portugal', 97: 'Taça da Liga', 79: '2. Bundesliga', 141: 'LaLiga 2', 136: 'Serie B', 62: 'Ligue 2', 203: 'Süper Lig', 307: 'Liga Saudita', 144: 'Liga Belga', 179: 'Premiership (Escócia)', 45: 'FA Cup', 48: 'Taça da Liga inglesa', 143: 'Copa del Rey', 137: 'Coppa Italia', 81: 'DFB-Pokal', 66: 'Taça de França', 90: 'Taça dos Países Baixos', 181: 'Taça da Escócia', 147: 'Taça da Bélgica', 206: 'Taça da Turquia' };
export async function onRequestGet(context) {
  const env = context.env, d = new URL(context.request.url).searchParams.get('d') || '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Response(JSON.stringify({ ok: false, error: 'data inválida' }), { status: 400, headers: JSON_H });
  return cachedJSON(context, '/api/tips/preview/' + d + '?v=3', 900, async () => {
    const games = [];
    for (const lid of Object.values(LG)) { const v = await kvGet(env, 'afodds_lg_' + d + '_' + lid); if (v && v.games) games.push(...v.games); }
    const leagues = [...new Set(games.map((g) => g.lg))], models = {}, info = { games: games.length, leagues: leagues.length, noModel: [] };
    for (const lid of leagues) {
      const s = season(d, lid);
      // Usa a mesma cache do /api/af/league (6 h)
      const res = await cachedJSON(context, '/api/af/league/' + lid + '/' + s + '?v=1', 21600, async () => { const g = await leagueResults(env, lid, s); return { ok: true, id: lid, season: s, n: g.length, g }; });
      const j = await res.json().catch(() => null);
      models[lid] = j && j.ok ? buildModel(j.g) : null;
      if (!models[lid]) info.noModel.push(LGNAME[lid] || lid);
    }
    const picks = [];
    games.forEach((g) => {
      if (Date.parse(g.utc) < Date.now() + 10 * 60e3) return;
      const P = predict(models[g.lg], g.h, g.a);
      if (!P) return;
      const b = pickGame(g, P);
      if (b) picks.push({ id: 'a' + g.id, game: g.h + ' – ' + g.a, lg: LGNAME[g.lg] || String(g.lg), utc: g.utc, ...b });
    });
    picks.sort((a, b) => b.ev - a.ev);
    return { ok: true, d, rules: 'odds Betano 1,70–3,50 · prob. = ½ modelo + ½ mercado · valor esperado ≥ 5% · 1 por jogo · máx. 15', info, picks: picks.slice(0, 15), extra: picks.length - Math.min(15, picks.length) };
  });
}
