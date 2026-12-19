// /api/tips/analytics — gráficos e estatísticas do histórico (método de valor, desde 8 dez 2026), a 10 unidades por aposta
// Usado pelo histórico da Tipora e do apostamelhor: banca ao longo do tempo, lucro por mês, forma recente,
// por mercado, por liga, por faixa de odd, destaques e probabilidade prevista vs acerto real.
import { JSON_H, kvGet } from '../../../lib/cf-shared.js';
import { settleDay } from '../../../lib/tips.js';
const SINCE = '2026-12-08', STAKE = 10, BANK0 = 200;
const r2 = (x) => Math.round(x * 100) / 100;
const mkt = (s) => { s = String(s || '').toUpperCase(); if (s === '1' || s === '2') return 'win'; if (s === 'X') return 'draw'; if (['1X', 'X2', '12'].includes(s)) return 'dc'; if (/^[OU]\d/.test(s)) return 'goals'; if (/BTTS/.test(s)) return 'btts'; return 'other'; };
const band = (o) => (o < 2 ? '1.70-1.99' : o < 2.5 ? '2.00-2.49' : '2.50+');
const agg = () => ({ n: 0, w: 0, l: 0, profit: 0 });
const add = (a, p) => { a.n++; if (p.res === 'W') { a.w++; a.profit += STAKE * (p.odd - 1); } else { a.l++; a.profit -= STAKE; } };
const fin = (a) => ({ n: a.n, w: a.w, l: a.l, hit: a.n ? r2((a.w / a.n) * 100) : 0, profit: r2(a.profit), roi: a.n ? r2((a.profit / (a.n * STAKE)) * 100) : 0 });
export async function onRequestGet(context) {
  const env = context.env, idx = ((await kvGet(env, 'tips_index')) || []).filter((d) => d >= SINCE).sort();
  const settled = [], bank = [], months = {}, days = [];
  let bal = BANK0;
  for (const d of idx) {
    let day = await kvGet(env, 'tips_' + d);
    if (!day) continue;
    day = await settleDay(context, d, day);
    let dp = 0, dn = 0;
    (day.picks || []).forEach((p) => {
      if (p.res !== 'W' && p.res !== 'L') return;
      const pr = p.res === 'W' ? STAKE * (p.odd - 1) : -STAKE;
      dp += pr; dn++; settled.push({ d, ...p });
    });
    if (!dn) continue;
    bal += dp; bank.push({ d, bank: r2(bal), profit: r2(dp) }); days.push({ d, profit: r2(dp), n: dn });
    const m = d.slice(0, 7); months[m] = months[m] || agg(); (day.picks || []).forEach((p) => { if (p.res === 'W' || p.res === 'L') add(months[m], p); });
  }
  const byM = {}, byL = {}, byB = {}, all = agg();
  let maxOdd = null, streak = 0, best = 0, cur = 0, curType = null, sumP = 0;
  settled.forEach((p) => {
    add(all, p); sumP += +p.p || 0;
    const k = mkt(p.sel); byM[k] = byM[k] || agg(); add(byM[k], p);
    const lg = p.lg || '?'; byL[lg] = byL[lg] || agg(); add(byL[lg], p);
    const b = band(p.odd); byB[b] = byB[b] || agg(); add(byB[b], p);
    if (p.res === 'W') { streak++; best = Math.max(best, streak); if (!maxOdd || p.odd > maxOdd.odd) maxOdd = { odd: p.odd, game: p.game, label: p.label, d: p.d }; } else streak = 0;
  });
  for (let i = settled.length - 1; i >= 0; i--) { const t = settled[i].res; if (curType === null) curType = t; if (t !== curType) break; cur++; }
  const bestDay = days.reduce((a, x) => (!a || x.profit > a.profit ? x : a), null);
  const leagues = Object.entries(byL).map(([lg, a]) => ({ lg, ...fin(a) })).filter((x) => x.n >= 3).sort((a, b) => b.profit - a.profit);
  return new Response(JSON.stringify({
    ok: true, since: SINCE, stake: STAKE, bank0: BANK0, total: fin(all),
    bank, months: Object.entries(months).map(([m, a]) => ({ m, ...fin(a) })),
    last20: settled.slice(-20).map((p) => ({ d: p.d, res: p.res, odd: p.odd, game: p.game, label: p.label })),
    markets: Object.entries(byM).map(([k, a]) => ({ k, ...fin(a) })).sort((a, b) => b.n - a.n),
    leaguesTop: leagues.slice(0, 5), leaguesBottom: leagues.slice(-5).reverse().filter((x) => !leagues.slice(0, 5).includes(x)),
    bands: ['1.70-1.99', '2.00-2.49', '2.50+'].filter((b) => byB[b]).map((b) => ({ b, ...fin(byB[b]) })),
    highlights: { maxOdd, bestDay, bestStreak: best, currentStreak: { type: curType, n: cur } },
    calibration: { predicted: settled.length ? r2((sumP / settled.length) * 100) : 0, actual: fin(all).hit, n: settled.length }
  }), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=300' } });
}
