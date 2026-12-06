// /api/vb/day — registo das value bets do dia (1 unidade em cada), para o histórico e o saldo.
// GET ?d=AAAA-MM-DD → as value bets registadas nesse dia (já com resultado quando os jogos acabam)
// POST {d, bets} → junta value bets novas de hoje, só de jogos que ainda não começaram. As já registadas nunca mudam (fica a odd da 1.ª vez que apareceram).
import { JSON_H, kvGet, kvPut } from '../../../lib/cf-shared.js';
import { settleDay } from '../../../lib/tips.js';
const MAXB = 60;
const lisbonToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
const out = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
export async function onRequestGet(context) {
  const d = new URL(context.request.url).searchParams.get('d') || lisbonToday();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return out({ ok: false, error: 'data inválida' }, 400);
  let day = await kvGet(context.env, 'vb_' + d);
  if (!day) return out({ ok: true, d, picks: [] });
  day = await settleDay(context, d, day, 'vb_');
  return out({ ok: true, d, ...day });
}
export async function onRequestPost(context) {
  const env = context.env;
  let b; try { b = await context.request.json(); } catch (e) { return out({ ok: false, error: 'pedido inválido' }, 400); }
  const d = lisbonToday();
  if (b.d !== d) return out({ ok: false, error: 'só se registam as de hoje' }, 400);
  const MK = { '1': 1, X: 1, '2': 1, '1X': 1, X2: 1, '12': 1, O15: 1, U15: 1, O25: 1, U25: 1, O35: 1, U35: 1, BTTSY: 1, BTTSN: 1 };
  const bets = (Array.isArray(b.bets) ? b.bets : []).slice(0, 80)
    .filter((p) => p && /^a?\d{3,9}$/.test(String(p.id)) && MK[p.sel] && p.odd > 1 && p.odd < 50 && Date.parse(p.utc) > Date.now() + 5 * 60e3)
    .map((p) => ({ id: +String(p.id).replace(/^a/, ''), src: String(p.id)[0] === 'a' ? 'af' : 'fd', game: String(p.game || '').slice(0, 80), lg: String(p.lg || '').slice(0, 40), utc: String(p.utc || '').slice(0, 25), sel: p.sel, label: String(p.label || '').slice(0, 70), odd: Math.round(p.odd * 100) / 100, house: String(p.house || '').slice(0, 20), p: Math.round((+p.p || 0) * 1000) / 1000, edge: Math.round((+p.edge || 0) * 1000) / 1000, res: null, score: null, added: new Date().toISOString() }));
  const day = (await kvGet(env, 'vb_' + d)) || { created: new Date().toISOString(), picks: [] };
  const have = new Set(day.picks.map((p) => p.src + p.id + p.sel));
  const add = bets.filter((p) => !have.has(p.src + p.id + p.sel)).slice(0, Math.max(0, MAXB - day.picks.length));
  if (!add.length) return out({ ok: true, saved: false });
  day.picks = day.picks.concat(add);
  await kvPut(env, 'vb_' + d, day);
  const idx = (await kvGet(env, 'vb_index')) || [];
  if (idx.indexOf(d) < 0) { idx.push(d); idx.sort(); await kvPut(env, 'vb_index', idx.slice(-120)); }
  return out({ ok: true, saved: true, added: add.length });
}
