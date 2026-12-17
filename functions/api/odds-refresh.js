// /api/odds-refresh — chamado de 5 em 5 minutos (GitHub Actions). Atualiza aos poucos as odds da API-Football na KV,
// respeitando o limite de pedidos por minuto: no máximo 5 pedidos por chamada, com intervalo entre eles.
import { afGet, noKey } from '../../lib/af.js';
import { JSON_H, kvGet, kvPut } from '../../lib/cf-shared.js';
import { LG, season, compactGame } from './odds-all.js';
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const day = (t) => new Date(t).toISOString().slice(0, 10);
export async function onRequestGet(context) {
  const env = context.env;
  if (!env.API_FOOTBALL_KEY) return noKey();
  const st = (await kvGet(env, 'afodds_state')) || { fx: {}, lg: {}, last: 0 };
  if (new URL(context.request.url).searchParams.get('diag') === '1') {
    // Diagnóstico: estado guardado e um teste de escrita na KV
    let w = 'ok'; try { await (env.DB || env.KV).put('diag_w', String(Date.now())); } catch (e) { w = String(e.message || e); }
    const today = day(Date.now()), fx = (await kvGet(env, 'afodds_fx_' + today)) || {};
    return new Response(JSON.stringify({ v: st.v, fx: st.fx, lg: Object.fromEntries(Object.entries(st.lg || {}).filter(([k]) => k.startsWith(today))), fxToday: Object.keys(fx).length, kvWrite: w }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  }
  if (st.v !== 4) { st.v = 4; st.fx = {}; st.lg = {}; } // lista de ligas mudou: volta a ler os jogos de cada dia
  // Trava de 20 s na cache (não gasta escritas no KV, que têm limite diário)
  const lockKey = new Request('https://apostamelhor.pt/__odds_lock'), cache = caches.default;
  if (await cache.match(lockKey)) return new Response(JSON.stringify({ ok: true, skipped: 'cedo demais' }), { headers: JSON_H });
  await cache.put(lockKey, new Response('1', { headers: { 'Cache-Control': 'max-age=20' } }));
  const now = Date.now(), dates = [0, 1, 2, 3].map((i) => day(now + i * 864e5));
  const want = new Set(Object.values(LG));
  let calls = 0; const done = []; const MAXC = env.AF_PROXY_URL ? 40 : 3;
  const call = async (path) => { if (calls) await sleep(env.AF_PROXY_URL ? 250 : 2500); calls++; return afGet(env, path, { noRetry: true }); };
  try {
    // 1) Lista de jogos de cada dia (renovada a cada 6 horas)
    for (const d of dates) {
      if (calls >= MAXC) break;
      if (st.fx[d] && now - st.fx[d] < 6 * 3600e3) continue;
      const r = await call('/fixtures?date=' + d + '&timezone=UTC');
      const info = {};
      (r.response || []).forEach((x) => { if (want.has(x.league.id)) info[x.fixture.id] = { id: x.fixture.id, utc: x.fixture.date, lg: x.league.id, h: x.teams.home.name, a: x.teams.away.name }; });
      await kvPut(env, 'afodds_fx_' + d, info); st.fx[d] = now; done.push('jogos ' + d);
    }
    // 2) Odds liga a liga, primeiro as mais antigas (hoje: de 15 em 15 min; outros dias: de 45 em 45 min)
    const todo = [];
    for (const d of dates) {
      const info = (await kvGet(env, 'afodds_fx_' + d)) || {};
      const lgs = [...new Set(Object.values(info).map((x) => x.lg))];
      lgs.forEach((lid) => { const k = d + '_' + lid, age = now - (st.lg[k] || 0); if (age > (d === dates[0] ? 15 : 45) * 60e3) todo.push([age, d, lid, info]); });
    }
    todo.sort((a, b) => b[0] - a[0]);
    for (const [, d, lid, info] of todo) {
      if (calls >= MAXC) break;
      const odds = {}; let page = 1, total = 1;
      do {
        const r = await call('/odds?league=' + lid + '&season=' + season(d, lid) + '&date=' + d + '&page=' + page);
        total = r.paging ? r.paging.total : 1;
        (r.response || []).forEach((x) => { odds[x.fixture.id] = x.bookmakers || []; });
        page++;
      } while (page <= total && page <= 3 && calls < MAXC + 2);
      const games = Object.values(info).filter((g) => g.lg === lid && odds[g.id]).map((g) => compactGame(g, odds[g.id])).filter(Boolean);
      await kvPut(env, 'afodds_lg_' + d + '_' + lid, { updated: new Date().toISOString(), games });
      st.lg[d + '_' + lid] = Date.now(); done.push('odds ' + d + ' liga ' + lid + ' (' + games.length + ')');
    }
  } catch (e) { done.push('erro: ' + String(e.message || e)); }
  // limpa estado de dias passados
  Object.keys(st.fx).forEach((d) => { if (d < dates[0]) delete st.fx[d]; });
  Object.keys(st.lg).forEach((k) => { if (k.slice(0, 10) < dates[0]) delete st.lg[k]; });
  if (done.length) await kvPut(env, 'afodds_state', st);
  return new Response(JSON.stringify({ ok: true, calls, done }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
}
