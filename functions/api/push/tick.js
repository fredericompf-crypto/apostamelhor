// /api/push/tick — vê os jogos de hoje e envia avisos: início, golo, intervalo e fim, para quem segue o jogo, a equipa ou a competição.
// Pode ser chamado por qualquer um (corre no máximo uma vez a cada 50 segundos) e é chamado de 5 em 5 minutos pelo GitHub Actions.
import { JSON_H, fdGet } from '../../../lib/cf-shared.js';
import { sendPush } from '../../../lib/webpush.js';
import { sendFcm } from '../../../lib/fcm.js';
const COMPS = 'PPL,PL,PD,SA,BL1,FL1,CL,DED,ELC,BSA';
const LIVE = ['IN_PLAY', 'PAUSED', 'LIVE'];
export async function onRequestGet({ env }) {
  const KV = env.PUSH || env.DB, token = env.FOOTBALL_DATA_TOKEN;
  if (!KV || !token) return new Response(JSON.stringify({ ok: false, error: 'configuração em falta' }), { headers: JSON_H });
  const last = parseInt((await KV.get('tick:last')) || '0', 10);
  if (Date.now() - last < 50000) return new Response(JSON.stringify({ ok: true, skipped: true }), { headers: JSON_H });
  await KV.put('tick:last', String(Date.now()));
  const d = await fdGet(token, '/matches?competitions=' + COMPS, { 'X-Unfold-Goals': 'true' });
  const prev = (await KV.get('tick:state', 'json')) || {};
  const state = {}, events = [];
  (d.matches || []).forEach((m) => {
    const sc = m.score && m.score.fullTime ? [m.score.fullTime.home || 0, m.score.fullTime.away || 0] : [0, 0];
    const p = prev[m.id], st = m.status;
    state[m.id] = { s: st, h: sc[0], a: sc[1] };
    if (!p) return; // primeira vez que vemos o jogo: só guardar
    const name = (m.homeTeam.shortName || m.homeTeam.name) + ' ' + sc[0] + '–' + sc[1] + ' ' + (m.awayTeam.shortName || m.awayTeam.name);
    const base = { mid: m.id, hid: m.homeTeam.id, aid: m.awayTeam.id, c: m.competition ? m.competition.code : '' };
    if (!LIVE.includes(p.s) && p.s !== 'FINISHED' && LIVE.includes(st) && st !== 'PAUSED') events.push({ ...base, title: '▶️ Começou: ' + (m.homeTeam.shortName || m.homeTeam.name) + ' – ' + (m.awayTeam.shortName || m.awayTeam.name), body: 'Acompanha em direto no apostamelhor.pt' });
    if (sc[0] + sc[1] > p.h + p.a) {
      const g = (m.goals || []).slice(-1)[0];
      const who = g && g.scorer ? g.scorer.name + (g.minute ? " (" + g.minute + "')" : '') : '';
      events.push({ ...base, title: '⚽ Golo! ' + name, body: who ? who + (g.type === 'PENALTY' ? ', de penálti' : g.type === 'OWN' ? ', na própria baliza' : '') : 'Vê o lance a lance no apostamelhor.pt' });
    }
    if (p.s !== 'PAUSED' && st === 'PAUSED') events.push({ ...base, title: '⏸️ Intervalo: ' + name, body: 'Estatísticas e odds ao intervalo no apostamelhor.pt' });
    if (p.s !== 'FINISHED' && st === 'FINISHED') events.push({ ...base, title: '🏁 Final: ' + name, body: 'Vê a ficha completa do jogo' });
  });
  await KV.put('tick:state', JSON.stringify(state), { expirationTtl: 3 * 86400 });
  let sent = 0, dead = 0;
  if (events.length) {
    let cursor; const subs = [];
    do { const l = await KV.list({ prefix: 'sub:', cursor }); cursor = l.list_complete ? null : l.cursor; for (const k of l.keys) { const r = await KV.get(k.name, 'json'); if (r) subs.push([k.name, r]); } } while (cursor);
    // App nativa (iOS e Android): tokens do Firebase, se o segredo FCM_SERVICE_ACCOUNT estiver configurado
    if (env.FCM_SERVICE_ACCOUNT) {
      let c2; do { const l = await KV.list({ prefix: 'nat:', cursor: c2 }); c2 = l.list_complete ? null : l.cursor; for (const k of l.keys) { const r = await KV.get(k.name, 'json'); if (r) subs.push([k.name, Object.assign({ native: true }, r)]); } } while (c2);
    }
    for (const [k, r] of subs) {
      for (const e of events) {
        if (!(r.matches.includes(e.mid) || r.teams.includes(e.hid) || r.teams.includes(e.aid) || r.comps.includes(e.c))) continue;
        const msg = { title: e.title, body: e.body, url: (r.native ? '/app?jogo=' : '/?jogo=') + e.mid, tag: 'jogo-' + e.mid };
        const code = r.native ? await sendFcm(env, KV, r.token, msg).catch(() => 0) : await sendPush(KV, r.sub, msg);
        if (code === 404 || code === 410) { await KV.delete(k); dead++; break; }
        sent++;
      }
    }
  }
  return new Response(JSON.stringify({ ok: true, events: events.length, sent, dead }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
}
