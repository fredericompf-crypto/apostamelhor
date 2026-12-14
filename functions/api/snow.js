// /api/snow — «Bola de neve» (double in): uma aposta por dia, odd mínima 2,00.
// Começa com 10 unidades; cada vitória passa tudo (stake + ganhos) para a aposta seguinte; ao fim de 4 vitórias seguidas
// fecha-se a bola com o lucro e volta-se a 10. Uma derrota perde a bola (as 10 unidades iniciais) e volta-se a 10.
// GET → aposta de hoje, estado da bola e histórico. POST {d, pick} → fixa a aposta de hoje (só uma vez, antes do jogo começar).
import { JSON_H, kvGet, kvPut } from '../../lib/cf-shared.js';
import { settleDay } from '../../lib/tips.js';
const BASE = 10, STEPS = 4, MIN_ODD = 2, MAX_ODD = 2.4;
// Mercados permitidos na bola de neve. Fora: empate e hipóteses duplas — uma hipótese dupla a odd 2 ou mais
// quer dizer que se está a apostar no lado que as casas dão como mais fraco.
const SNOW_OK = { '1': 1, '2': 1, O15: 1, U15: 1, O25: 1, U25: 1, O35: 1, U35: 1, BTTSY: 1, BTTSN: 1 };
const snowValid = (p) => !!(p && SNOW_OK[p.sel] && p.odd >= MIN_ODD && p.odd <= MAX_ODD);
const lisbonToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
const out = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
const MK = { '1': 1, X: 1, '2': 1, '1X': 1, X2: 1, '12': 1, O15: 1, U15: 1, O25: 1, U25: 1, O35: 1, U35: 1, BTTSY: 1, BTTSN: 1 };
export async function onRequestGet(context) {
  const env = context.env, idx = ((await kvGet(env, 'snow_index')) || []).slice(-120);
  let step = 1, stake = BASE, profit = 0, done = 0, burst = 0, best = 0;
  const hist = [];
  for (const d of idx) {
    let day = await kvGet(env, 'snow_' + d);
    if (!day || !day.picks || !day.picks.length) continue;
    day = await settleDay(context, d, day, 'snow_');
    const p = day.picks[0], row = { d, game: p.game, lg: p.lg, utc: p.utc, sel: p.sel, label: p.label, odd: p.odd, res: p.res, score: p.score, id: p.id, src: p.src, step, stake: Math.round(stake * 100) / 100 };
    if (p.res === 'W') {
      const ret = stake * p.odd; row.ret = Math.round(ret * 100) / 100;
      if (step >= STEPS) { profit += ret - BASE; done++; best = Math.max(best, ret - BASE); row.closed = Math.round((ret - BASE) * 100) / 100; step = 1; stake = BASE; }
      else { step++; stake = ret; }
    } else if (p.res === 'L') { profit -= BASE; burst++; row.lost = BASE; step = 1; stake = BASE; }
    hist.push(row);
  }
  const today = lisbonToday(), last = hist[hist.length - 1];
  const pending = last && !last.res ? last : null;
  return out({ ok: true, base: BASE, steps: STEPS, minOdd: MIN_ODD, today, pick: last && last.d === today ? last : null, pending,
    next: { step, stake: Math.round(stake * 100) / 100 }, profit: Math.round(profit * 100) / 100, done, burst, best: Math.round(best * 100) / 100, hist: hist.slice(-30).reverse() });
}
export async function onRequestPost(context) {
  const env = context.env;
  let b; try { b = await context.request.json(); } catch (e) { return out({ ok: false, error: 'pedido inválido' }, 400); }
  const d = lisbonToday();
  if (b.d !== d) return out({ ok: false, error: 'só se fixa a aposta de hoje' }, 400);
  // {skip:true}: hoje não há aposta que cumpra as regras — tira a de hoje se for inválida e ainda não tiver começado (a bola fica no mesmo degrau)
  if (b.skip) {
    const cur = await kvGet(env, 'snow_' + d), c0 = cur && cur.picks && cur.picks[0];
    if (!c0 || snowValid(c0) || !(Date.parse(c0.utc) > Date.now() + 5 * 60e3)) return out({ ok: true, removed: false });
    await kvPut(env, 'snow_' + d, null);
    const ix = ((await kvGet(env, 'snow_index')) || []).filter((x) => x !== d); await kvPut(env, 'snow_index', ix);
    if (await kvGet(env, 'tg_am_snow_' + d)) await kvPut(env, 'tg_am_snow_skip_' + d, c0.game + ' · ' + c0.label);
    await kvPut(env, 'tg_am_snow_' + d, 1); // não volta a publicar a de hoje
    return out({ ok: true, removed: true });
  }
  const p = b.pick || {};
  if (!/^a?\d{3,9}$/.test(String(p.id)) || !snowValid(p)) return out({ ok: false, error: 'aposta inválida' }, 400);
  // Já há aposta hoje: só pode ser trocada se não cumprir as regras atuais e o jogo ainda não tiver começado
  const cur = await kvGet(env, 'snow_' + d), c0 = cur && cur.picks && cur.picks[0];
  let replaced = false;
  if (c0) {
    if (snowValid(c0) || !(Date.parse(c0.utc) > Date.now() + 5 * 60e3)) return out({ ok: true, saved: false });
    replaced = true;
  }
  if (!(Date.parse(p.utc) > Date.now() + 10 * 60e3)) return out({ ok: false, error: 'o jogo já está a começar' }, 400);
  // Só fixa um jogo novo se a aposta anterior já estiver decidida (a bola segue em sequência)
  const idx = (await kvGet(env, 'snow_index')) || [];
  const prevD = idx[idx.length - 1];
  if (prevD && prevD !== d) { const pd = await kvGet(env, 'snow_' + prevD); if (pd && pd.picks && pd.picks[0] && !pd.picks[0].res && Date.parse(pd.picks[0].utc) > Date.now() - 6 * 3600e3) return out({ ok: false, error: 'a aposta anterior ainda não terminou' }, 409); }
  const pick = { id: +String(p.id).replace(/^a/, ''), src: String(p.id)[0] === 'a' ? 'af' : 'fd', game: String(p.game || '').slice(0, 80), lg: String(p.lg || '').slice(0, 40), utc: String(p.utc || '').slice(0, 25), sel: p.sel, label: String(p.label || '').slice(0, 60), odd: Math.round(p.odd * 100) / 100, p: Math.round((+p.p || 0) * 1000) / 1000, res: null, score: null };
  await kvPut(env, 'snow_' + d, { created: new Date().toISOString(), picks: [pick], replaced: replaced ? c0.game + ' · ' + c0.label : undefined });
  if (replaced) { await kvPut(env, 'tg_am_snow_' + d, 0); await kvPut(env, 'tg_am_snow_fix_' + d, 1); } // o Telegram publica a correção
  if (idx.indexOf(d) < 0) { idx.push(d); idx.sort(); await kvPut(env, 'snow_index', idx.slice(-365)); }
  return out({ ok: true, saved: true });
}
