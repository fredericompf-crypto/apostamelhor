// /api/tips/preview?d=AAAA-MM-DD — calcula no servidor as Apostas do dia (método de valor) para esse dia,
// com as odds já guardadas e os resultados da época de cada liga. Não publica nada: só mostra.
import { JSON_H, kvGet } from '../../../lib/cf-shared.js';
import { LG, season } from '../odds-all.js';
import { leagueResults, buildModel, predict, pickGame, candidates } from '../../../lib/valuepicks.js';
import { cachedJSON } from '../../../lib/af.js';
const LGNAME = { 94: 'Liga Portugal', 39: 'Premier League', 140: 'LaLiga', 135: 'Serie A', 78: 'Bundesliga', 61: 'Ligue 1', 2: 'Liga dos Campeões', 88: 'Eredivisie', 40: 'Championship', 71: 'Brasileirão', 3: 'Liga Europa', 848: 'Liga Conferência', 95: 'Liga 2', 96: 'Taça de Portugal', 97: 'Taça da Liga', 79: '2. Bundesliga', 141: 'LaLiga 2', 136: 'Serie B', 62: 'Ligue 2', 203: 'Süper Lig', 307: 'Liga Saudita', 144: 'Liga Belga', 179: 'Premiership (Escócia)', 45: 'FA Cup', 48: 'Taça da Liga inglesa', 143: 'Copa del Rey', 137: 'Coppa Italia', 81: 'DFB-Pokal', 66: 'Taça de França', 90: 'Taça dos Países Baixos', 181: 'Taça da Escócia', 147: 'Taça da Bélgica', 206: 'Taça da Turquia', 41: 'League One (Inglaterra)', 42: 'League Two (Inglaterra)', 180: 'Championship (Escócia)', 197: 'Super Liga (Grécia)', 318: 'Liga do Chipre', 383: 'Liga de Israel', 188: 'A-League (Austrália)', 305: 'Liga do Catar', 301: 'Liga dos Emirados', 233: 'Liga do Egito', 200: 'Botola (Marrocos)' };
export async function onRequestGet(context) {
  const env = context.env, d = new URL(context.request.url).searchParams.get('d') || '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Response(JSON.stringify({ ok: false, error: 'data inválida' }), { status: 400, headers: JSON_H });
  const dbg = new URL(context.request.url).searchParams.get('debug') === '1';
  return cachedJSON(context, '/api/tips/preview/' + d + '?v=3' + (dbg ? '&debug=1' : ''), 900, async () => {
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
    const picks = [], why = [];
    games.forEach((g) => {
      if (Date.parse(g.utc) < Date.now() + 10 * 60e3) return;
      const P = predict(models[g.lg], g.h, g.a);
      if (dbg) {
        // Diagnóstico: o melhor mercado de cada jogo, mesmo abaixo do mínimo (motivo pelo qual não entrou)
        const Mo = models[g.lg], nh = Mo && Mo.R[g.h] ? Mo.R[g.h].n : 0, na = Mo && Mo.R[g.a] ? Mo.R[g.a].n : 0;
        let best = null;
        if (P) candidates(P, g.h, g.a).forEach(([sel, , p, mk, opt]) => { const r = g.mk && g.mk[mk] ? g.mk[mk].find((z) => z[0] === opt) : null; if (!r || !r[1] || !r[2]) return; const pb = 0.5 * p + 0.5 * r[2], ev = pb * r[1] - 1; const ok = r[1] >= 1.7 && r[1] <= 3.5; if (ok && (!best || ev > best.ev)) best = { sel, odd: r[1], model: Math.round(p * 100), market: Math.round(r[2] * 100), ev: Math.round(ev * 1000) / 10 }; });
        why.push({ lg: LGNAME[g.lg] || g.lg, jogo: g.h + ' – ' + g.a, jogosEquipas: nh + '/' + na, melhor: P ? best : 'sem previsão (equipa com menos de 4 jogos nesta prova)' });
      }
      if (!P) return;
      const b = pickGame(g, P);
      if (b) picks.push({ id: 'a' + g.id, game: g.h + ' – ' + g.a, lg: LGNAME[g.lg] || String(g.lg), utc: g.utc, ...b });
    });
    picks.sort((a, b) => b.ev - a.ev);
    return { ok: true, d, ...(dbg ? { why } : {}), rules: 'odds Betano 1,70–3,50 · prob. = ½ modelo + ½ mercado · valor esperado ≥ 5% · 1 por jogo · máx. 15', info, picks: picks.slice(0, 15), extra: picks.length - Math.min(15, picks.length) };
  });
}
