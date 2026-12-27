// /api/odds-all?d=2026-12-06 — odds reais (API-Football) dos jogos das ligas do site num dia:
// odds da Betano (casa licenciada em Portugal) e probabilidade justa = consenso de todas as casas sem margem, mercado a mercado.
// Os dados são recolhidos aos poucos por /api/odds-refresh (o plano tem limite de pedidos por minuto) e guardados na KV.
import { JSON_H, kvGet, kvPut } from '../../lib/cf-shared.js';
// Código football-data → id da liga na API-Football
// Ligas com odds: as 10 principais + taças das grandes ligas (FA Cup, Taça da Liga inglesa, Copa del Rey, Coppa Italia, DFB-Pokal, Taça de França, Países Baixos, Escócia, Bélgica, Turquia)
// Antes: as 10 principais + Liga Europa, Conferência, Liga 2, Taças de Portugal e da Liga, 2.ª divisões grandes, Turquia, Arábia Saudita, Bélgica e Escócia
const LG = { PPL: 94, PL: 39, PD: 140, SA: 135, BL1: 78, FL1: 61, CL: 2, DED: 88, ELC: 40, BSA: 71, UEL: 3, UECL: 848, PT2: 95, TP: 96, TL: 97, BL2: 79, SD: 141, SB: 136, FL2: 62, TSL: 203, SPL: 307, BJL: 144, SPF: 179,
  FAC: 45, EFL: 48, CDR: 143, CIT: 137, DFB: 81, CDF: 66, KNV: 90, SCC: 181, BEC: 147, TRC: 206,
  EL1: 41, EL2: 42, SCH: 180, GSL: 197, CYP: 318, ISR: 383, ALG: 188, QSL: 305, UAE: 301, EGY: 233, MAR: 200 }; // ligas que jogam no Natal/inverno (pedido do Ola, 27 dez) // taças das grandes ligas
const PT_BOOK = 'Betano';
// Quando a Betano não tem odds para um jogo (acontece em provas europeias e em ligas menos seguidas), usa a primeira destas casas,
// com margens parecidas às da Betano. A Pinnacle fica de fora: as odds dela são mais altas e dariam valor a mais.
const REF_BOOKS = [PT_BOOK, 'Bet365', 'William Hill', 'Unibet', 'Betway', 'Bwin', '888Sport', 'BetVictor', 'Marathonbet', '1xBet'];
// Mercados mostrados (nome API → grupo de opções que somam 100%)
const MK = {
  'Match Winner': 'all', 'Double Chance': 'dc', 'Goals Over/Under': 'line', 'Both Teams Score': 'all', 'First Half Winner': 'all',
  'Goals Over/Under First Half': 'line', 'Goals Over/Under - Second Half': 'line', 'Corners Over Under': 'line', 'HT/FT Double': 'all',
  'Both Teams Score - First Half': 'all', 'Total - Home': 'line', 'Total - Away': 'line', 'Clean Sheet - Home': 'all', 'Clean Sheet - Away': 'all'
};
const lineOf = (opt) => { const m = /(-?\d+(?:\.\d+)?)\s*$/.exec(opt); return m ? m[1] : ''; };
// Probabilidades sem margem de uma casa num mercado: normaliza cada grupo (linha) a 100%
function fairBook(kind, opts) {
  const out = {}, groups = {};
  Object.entries(opts).forEach(([o, v]) => { if (!(v > 1)) return; const g = kind === 'line' ? lineOf(o) : 'x'; (groups[g] = groups[g] || []).push([o, v]); });
  Object.values(groups).forEach((g) => {
    if (kind === 'line' && g.length !== 2) return;
    if (kind === 'all' && g.length < 2) return;
    const s = g.reduce((a, [, v]) => a + 1 / v, 0), tot = kind === 'dc' ? 2 : 1;
    if (kind === 'yn') return; // sem par fechado: não dá para tirar a margem
    g.forEach(([o, v]) => { out[o] = (1 / v / s) * tot; });
  });
  return out;
}
const season = (d, lid) => { const y = +d.slice(0, 4), m = +d.slice(5, 7); return lid === 71 ? y : m >= 7 ? y : y - 1; };

// Converte as odds de um jogo (todas as casas) no formato compacto do site
export function compactGame(g, books) {
  const mk = {}; let ref = null;
  Object.keys(MK).forEach((name) => {
    const kind = MK[name], sum = {}, cnt = {}, byBook = {}; let pt = null;
    books.forEach((bk) => {
      const bet = (bk.bets || []).find((b) => b.name === name);
      if (!bet) return;
      const o = {}; (bet.values || []).forEach((v) => { o[String(v.value)] = parseFloat(v.odd); });
      byBook[bk.name] = o;
      const f = fairBook(kind, o);
      Object.entries(f).forEach(([k, p]) => { const w = bk.name === 'Pinnacle' ? 2 : 1; sum[k] = (sum[k] || 0) + p * w; cnt[k] = (cnt[k] || 0) + w; });
    });
    const refName = REF_BOOKS.find((b) => byBook[b]); pt = refName ? byBook[refName] : null;
    if (name === 'Match Winner' && refName) ref = refName;
    const rows = Object.keys(sum).filter((k) => cnt[k] >= 2).map((k) => [k, pt && pt[k] > 1 ? pt[k] : null, Math.round((sum[k] / cnt[k]) * 10000) / 10000]);
    if (rows.length) mk[name] = rows;
  });
  return Object.keys(mk).length ? { ...g, books: books.map((b) => b.name), ref, mk } : null;
}
export { LG, season };

// Junta o que o /api/odds-refresh já guardou na KV (não gasta pedidos à API-Football)
export async function onRequestGet(context) {
  const env = context.env;
  const u = new URL(context.request.url), d = u.searchParams.get('d') || new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Response('data inválida', { status: 400 });
  const cache = caches.default, key = new Request(u.origin + '/api/odds-all/' + d + '?v=3');
  const hit = await cache.match(key);
  if (hit) return hit;
  const games = [], upd = [];
  for (const lid of Object.values(LG)) {
    const v = await kvGet(env, 'afodds_lg_' + d + '_' + lid);
    if (v && v.games) { games.push(...v.games); upd.push(v.updated); }
  }
  const body = { ok: true, d, book: PT_BOOK, updated: upd.sort().pop() || null, games };
  const res = new Response(JSON.stringify(body), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=' + (games.length ? 300 : 60) } });
  context.waitUntil(cache.put(key, res.clone()));
  return res;
}
