// /api/vb/history — histórico das value bets: dia a dia, com o saldo a 1 unidade por aposta
import { JSON_H, kvGet } from '../../../lib/cf-shared.js';
import { settleDay } from '../../../lib/tips.js';
export async function onRequestGet(context) {
  const env = context.env, idx = ((await kvGet(env, 'vb_index')) || []).slice(-60);
  const days = []; let staked = 0, ret = 0, w = 0, l = 0, pend = 0;
  for (const d of idx.slice().reverse()) {
    let day = await kvGet(env, 'vb_' + d);
    if (!day) continue;
    day = await settleDay(context, d, day, 'vb_');
    let ds = 0, dr = 0, dw = 0, dl = 0, dp = 0;
    day.picks.forEach((p) => { if (p.res === 'W') { ds += 1; dr += p.odd; dw++; } else if (p.res === 'L') { ds += 1; dl++; } else if (p.res !== 'V') dp++; });
    staked += ds; ret += dr; w += dw; l += dl; pend += dp;
    days.push({ d, n: day.picks.length, w: dw, l: dl, pend: dp, staked: ds, profit: Math.round((dr - ds) * 100) / 100, picks: day.picks });
  }
  return new Response(JSON.stringify({ ok: true, staked, ret: Math.round(ret * 100) / 100, profit: Math.round((ret - staked) * 100) / 100, w, l, pend, days }), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=120' } });
}
