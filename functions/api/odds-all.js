// /api/odds-all?d=2026-12-06 — odds reais (API-Football) dos jogos das ligas do site num dia:
// odds da Betano (casa licenciada em Portugal) e probabilidade justa = consenso de todas as casas sem margem, mercado a mercado.
// Guardado na KV (vale para todo o mundo) e renovado a cada 20 minutos (10 no próprio dia).
import { afGet, noKey } from '../../lib/af.js';
import { JSON_H, kvGet, kvPut } from '../../lib/cf-shared.js';
// Código football-data → id da liga na API-Football
const LG = { PPL: 94, PL: 39, PD: 140, SA: 135, BL1: 78, FL1: 61, CL: 2, DED: 88, ELC: 40, BSA: 71 };
const PT_BOOK = 'Betano';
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

async function build(env, d) {
  const fx = await afGet(env, '/fixtures?date=' + d + '&timezone=UTC');
  const want = new Set(Object.values(LG)), info = {};
  (fx.response || []).forEach((x) => { if (want.has(x.league.id)) info[x.fixture.id] = { id: x.fixture.id, utc: x.fixture.date, lg: x.league.id, h: x.teams.home.name, a: x.teams.away.name, st: x.fixture.status.short }; });
  const leagues = [...new Set(Object.values(info).map((x) => x.lg))];
  const odds = {};
  for (const lid of leagues) {
    let page = 1, total = 1;
    do {
      const r = await afGet(env, '/odds?league=' + lid + '&season=' + season(d, lid) + '&date=' + d + '&page=' + page);
      total = r.paging ? r.paging.total : 1;
      (r.response || []).forEach((x) => { odds[x.fixture.id] = x.bookmakers || []; });
      page++;
    } while (page <= total && page <= 4);
  }
  const games = [];
  Object.values(info).forEach((g) => {
    const books = odds[g.id];
    if (!books || !books.length) return;
    const mk = {};
    Object.keys(MK).forEach((name) => {
      const kind = MK[name], sum = {}, cnt = {}; let pt = null;
      books.forEach((bk) => {
        const bet = (bk.bets || []).find((b) => b.name === name);
        if (!bet) return;
        const o = {}; (bet.values || []).forEach((v) => { o[String(v.value)] = parseFloat(v.odd); });
        if (bk.name === PT_BOOK) pt = o;
        const f = fairBook(kind, o);
        Object.entries(f).forEach(([k, p]) => { const w = bk.name === 'Pinnacle' ? 2 : 1; sum[k] = (sum[k] || 0) + p * w; cnt[k] = (cnt[k] || 0) + w; });
      });
      // Só opções com pelo menos 2 casas no consenso
      const rows = Object.keys(sum).filter((k) => cnt[k] >= 2).map((k) => [k, pt && pt[k] > 1 ? pt[k] : null, Math.round((sum[k] / cnt[k]) * 10000) / 10000]);
      if (rows.length) mk[name] = rows;
    });
    if (Object.keys(mk).length) games.push({ ...g, books: books.map((b) => b.name), mk });
  });
  return { ok: true, d, updated: new Date().toISOString(), book: PT_BOOK, games };
}

export async function onRequestGet(context) {
  const env = context.env;
  if (!env.API_FOOTBALL_KEY) return noKey();
  const u = new URL(context.request.url), d = u.searchParams.get('d') || new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Response('data inválida', { status: 400 });
  const cache = caches.default, key = new Request(u.origin + '/api/odds-all/' + d + '?v=1');
  const hit = await cache.match(key);
  if (hit) return hit;
  const today = new Date().toISOString().slice(0, 10), maxAge = (d === today ? 10 : 20) * 60e3;
  let body = await kvGet(env, 'afodds_' + d);
  if (!body || Date.now() - new Date(body.updated).getTime() > maxAge) {
    try { body = await build(env, d); context.waitUntil(kvPut(env, 'afodds_' + d, body)); }
    catch (e) { if (!body) return new Response(JSON.stringify({ ok: false, error: String(e.message || e) }), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=60' } }); body.stale = true; }
  }
  const res = new Response(JSON.stringify(body), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=300' } });
  context.waitUntil(cache.put(key, res.clone()));
  return res;
}
