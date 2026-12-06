// /api/tips/day — apostas sugeridas do dia.
// GET ?d=AAAA-MM-DD → as sugestões guardadas desse dia (já com resultado quando os jogos acabaram)
// POST {d, picks} → guarda as sugestões do dia (só a primeira vez, e só para hoje): ficam fixas para o histórico ser honesto
import { JSON_H, kvGet, kvPut } from '../../../lib/cf-shared.js';
import { settleDay } from '../../../lib/tips.js';
const lisbonToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
const out = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
export async function onRequestGet(context) {
  const u = new URL(context.request.url), d = u.searchParams.get('d') || lisbonToday();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return out({ ok: false, error: 'data inválida' }, 400);
  let day = await kvGet(context.env, 'tips_' + d);
  if (!day) return out({ ok: true, d, picks: null });
  day = await settleDay(context, d, day);
  return out({ ok: true, d, ...day });
}
export async function onRequestPost(context) {
  const env = context.env;
  let b; try { b = await context.request.json(); } catch (e) { return out({ ok: false, error: 'pedido inválido' }, 400); }
  const d = lisbonToday();
  if (b.d !== d) return out({ ok: false, error: 'só se guardam as sugestões de hoje' }, 400);
  if (await kvGet(env, 'tips_' + d)) return out({ ok: true, saved: false });
  const MK = { '1': 1, X: 1, '2': 1, '1X': 1, X2: 1, '12': 1, O15: 1, U15: 1, O25: 1, U25: 1, O35: 1, U35: 1, BTTSY: 1, BTTSN: 1 };
  const picks = (Array.isArray(b.picks) ? b.picks : []).slice(0, 25).filter((p) => p && /^\d{3,9}$/.test(String(p.id)) && MK[p.sel] && p.odd > 1 && p.odd < 30)
    .map((p) => ({ id: +p.id, game: String(p.game || '').slice(0, 80), lg: String(p.lg || '').slice(0, 40), utc: String(p.utc || '').slice(0, 25), sel: p.sel, label: String(p.label || '').slice(0, 60), odd: Math.round(p.odd * 100) / 100, est: !!p.est, p: Math.round((+p.p || 0) * 1000) / 1000, res: null, score: null }));
  if (picks.length < 5) return out({ ok: false, error: 'sugestões insuficientes' }, 400);
  await kvPut(env, 'tips_' + d, { created: new Date().toISOString(), picks });
  const idx = (await kvGet(env, 'tips_index')) || [];
  if (idx.indexOf(d) < 0) { idx.push(d); idx.sort(); await kvPut(env, 'tips_index', idx.slice(-120)); }
  return out({ ok: true, saved: true, n: picks.length });
}
