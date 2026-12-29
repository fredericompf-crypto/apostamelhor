// /api/tips/day — apostas sugeridas do dia.
// GET ?d=AAAA-MM-DD → as sugestões guardadas desse dia (já com resultado quando os jogos acabaram)
// POST {d, picks} → guarda as sugestões do dia (só hoje). As já guardadas nunca mudam; jogos novos que ainda não começaram completam a lista até MAXP
import { JSON_H, kvGet, kvPut } from '../../../lib/cf-shared.js';
import { settleDay } from '../../../lib/tips.js';
import { sendTopic } from '../../../lib/fcm.js';
// Aviso da Tipora quando as apostas do dia ficam publicadas (um tópico por língua)
const TP = { en: ['Today\'s tips are in', '{n} tips · first kick-off {t}'], es: ['Ya están los pronósticos de hoy', '{n} pronósticos · primer partido a las {t}'], it: ['Ecco i pronostici di oggi', '{n} pronostici · prima partita alle {t}'], de: ['Die Tipps von heute sind da', '{n} Tipps · erster Anstoß {t}'], pt: ['Já há apostas do dia', '{n} apostas · primeiro jogo às {t}'] };
const TZ = { en: 'Europe/London', es: 'Europe/Madrid', it: 'Europe/Rome', de: 'Europe/Berlin', pt: 'Europe/Lisbon' };
// Aviso de apostas NOVAS acrescentadas mais tarde no dia (pedido do Ola: avisar sempre que entram apostas novas)
const TPN = { en: ['New tips added', '+{n} · kick-off {t}'], es: ['Nuevos pronósticos', '+{n} · primer partido a las {t}'], it: ['Nuovi pronostici', '+{n} · prima partita alle {t}'], de: ['Neue Tipps', '+{n} · Anstoß {t}'], pt: ['Novas dicas', '+{n} · primeiro jogo às {t}'] };
export async function notifyNew(env, picks) {
  const first = picks.map((p) => Date.parse(p.utc)).filter(Boolean).sort((a, b) => a - b)[0];
  for (const l of Object.keys(TPN)) {
    const t = first ? new Date(first).toLocaleTimeString(l === 'en' ? 'en-GB' : l, { hour: '2-digit', minute: '2-digit', timeZone: TZ[l] }) : '';
    const one = picks.length === 1 ? picks[0].game : '';
    try { await sendTopic(env, env.DB, 'tips_' + l, { title: TPN[l][0] + (one ? ': ' + one : ''), body: TPN[l][1].replace('{n}', picks.length).replace('{t}', t), tag: 'tips-new' }); } catch (e) {}
  }
}
export async function notifyTips(env, picks) {
  const first = picks.map((p) => Date.parse(p.utc)).filter(Boolean).sort((a, b) => a - b)[0];
  for (const l of Object.keys(TP)) {
    const t = first ? new Date(first).toLocaleTimeString(l === 'en' ? 'en-GB' : l, { hour: '2-digit', minute: '2-digit', timeZone: TZ[l] }) : '';
    try { await sendTopic(env, env.DB, 'tips_' + l, { title: TP[l][0], body: TP[l][1].replace('{n}', picks.length).replace('{t}', t), tag: 'tips-day' }); } catch (e) {}
  }
}
// Máximo de sugestões por dia (o cliente também limita)
const MAXP = 20;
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
  const prev = await kvGet(env, 'tips_' + d);
  const MK = { '1': 1, X: 1, '2': 1, '1X': 1, X2: 1, '12': 1, O15: 1, U15: 1, O25: 1, U25: 1, O35: 1, U35: 1, BTTSY: 1, BTTSN: 1 };
  // id: número da football-data ou "a" + número da API-Football (src: 'af')
  const picks = (Array.isArray(b.picks) ? b.picks : []).slice(0, 25).filter((p) => p && /^a?\d{3,9}$/.test(String(p.id)) && MK[p.sel] && p.odd > 1 && p.odd < 30)
    .map((p) => ({ id: +String(p.id).replace(/^a/, ''), src: String(p.id)[0] === 'a' ? 'af' : 'fd', game: String(p.game || '').slice(0, 80), lg: String(p.lg || '').slice(0, 40), utc: String(p.utc || '').slice(0, 25), sel: p.sel, label: String(p.label || '').slice(0, 60), odd: Math.round(p.odd * 100) / 100, est: !!p.est, p: Math.round((+p.p || 0) * 1000) / 1000, res: null, score: null }));
  // Só entram jogos que ainda não começaram (mais de 5 min para o início): o histórico continua honesto
  const lx = (u) => new Date(u).toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
  const fut = picks.filter((p) => Date.parse(p.utc) > Date.now() + 5 * 60e3 && lx(p.utc) === d); // só jogos de hoje
  if (prev) {
    // Completa a lista até 20: as sugestões já guardadas nunca mudam, só se juntam jogos novos que ainda não começaram
    const have = new Set(prev.picks.map((p) => (p.src || 'fd') + p.id).concat(prev.blocked || [])), // blocked: jogos retirados à mão, não voltam a entrar
      add = fut.filter((p) => !have.has(p.src + p.id)).slice(0, Math.max(0, MAXP - prev.picks.length));
    if (!add.length) return out({ ok: true, saved: false });
    prev.picks = prev.picks.concat(add.map((p) => ({ ...p, added: new Date().toISOString() })));
    const firstReal = prev.moved && !prev.notified && prev.picks.length >= 3; // dia criado por apostas mudadas de ontem: avisar na primeira lista a sério
    if (firstReal) prev.notified = true;
    await kvPut(env, 'tips_' + d, prev);
    const hNow = +new Date().toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Europe/Lisbon' });
    if (firstReal) context.waitUntil(notifyTips(env, prev.picks));
    // Apostas novas a meio do dia: avisa sempre (de madrugada não; o aviso das 8h já as inclui)
    else if (hNow >= 7 && !(prev.quiet && !prev.notified) && !(prev.moved && !prev.notified)) context.waitUntil(notifyNew(env, add));
    return out({ ok: true, saved: true, added: add.length });
  }
  if (fut.length < 3) return out({ ok: false, error: 'sugestões insuficientes' }, 400);
  // Publicadas de madrugada (00h01, pedido do Ola): ficam visíveis já, mas o aviso na app só sai às 8h (tg/tick)
  const hLx = +new Date().toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Europe/Lisbon' });
  const quiet = hLx < 7;
  await kvPut(env, 'tips_' + d, { created: new Date().toISOString(), picks: fut.slice(0, MAXP), ...(quiet ? { quiet: true } : {}) });
  if (!quiet) context.waitUntil(notifyTips(env, fut.slice(0, MAXP)));
  const idx = (await kvGet(env, 'tips_index')) || [];
  if (idx.indexOf(d) < 0) { idx.push(d); idx.sort(); await kvPut(env, 'tips_index', idx.slice(-120)); }
  return out({ ok: true, saved: true, n: picks.length });
}
