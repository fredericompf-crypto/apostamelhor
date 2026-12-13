// /api/push/tick — vê os jogos de hoje e envia avisos: início, golo, intervalo e fim, para quem segue o jogo, a equipa ou a competição.
// Pode ser chamado por qualquer um (corre no máximo uma vez a cada 50 segundos) e é chamado de 5 em 5 minutos pelo GitHub Actions.
import { JSON_H, fdGet } from '../../../lib/cf-shared.js';
import { sendPush } from '../../../lib/webpush.js';
import { sendFcm } from '../../../lib/fcm.js';
import { afGet } from '../../../lib/af.js';
const COMPS = 'PPL,PL,PD,SA,BL1,FL1,CL,DED,ELC,BSA';
const LIVE = ['IN_PLAY', 'PAUSED', 'LIVE'];
export async function onRequestGet({ env }) {
  const KV = env.PUSH || env.DB, token = env.FOOTBALL_DATA_TOKEN;
  if (!KV || !token) return new Response(JSON.stringify({ ok: false, error: 'configuração em falta' }), { headers: JSON_H });
  // Trava de 50 s na cache (não gasta escritas no KV, que têm limite diário)
  const lockKey = new Request('https://apostamelhor.pt/__tick_lock'), cache = caches.default;
  if (await cache.match(lockKey)) return new Response(JSON.stringify({ ok: true, skipped: true }), { headers: JSON_H });
  await cache.put(lockKey, new Response('1', { headers: { 'Cache-Control': 'max-age=50' } }));
  const kvSave = async (k, v, prevV) => { const t = JSON.stringify(v); if (t === JSON.stringify(prevV || {})) return; try { await KV.put(k, t, { expirationTtl: 3 * 86400 }); } catch (e) {} };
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
  await kvSave('tick:state', state, prev);
  let sent = 0, dead = 0;
  // Jogos guardados nos favoritos dos Livescores (API-Football, todas as ligas)
  const subs = [];
  {
    let cursor;
    do { const l = await KV.list({ prefix: 'sub:', cursor }); cursor = l.list_complete ? null : l.cursor; for (const k of l.keys) { const r = await KV.get(k.name, 'json'); if (r) subs.push([k.name, r]); } } while (cursor);
    // App nativa (iOS e Android): tokens do Firebase, se o segredo FCM_SERVICE_ACCOUNT estiver configurado
    if (env.FCM_SERVICE_ACCOUNT) {
      let c2; do { const l = await KV.list({ prefix: 'nat:', cursor: c2 }); c2 = l.list_complete ? null : l.cursor; for (const k of l.keys) { const r = await KV.get(k.name, 'json'); if (r) subs.push([k.name, Object.assign({ native: true }, r)]); } } while (c2);
    }
  }
  const afIds = [...new Set(subs.flatMap(([, r]) => r.afm || []))];
  if (afIds.length && env.API_FOOTBALL_KEY) {
    const aprev = (await KV.get('tick:afstate', 'json')) || {}, astate = {};
    const DONE = ['FT', 'AET', 'PEN', 'AWD', 'WO', 'CANC', 'ABD'], AFL = ['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT', 'SUSP'];
    // Não volta a perguntar por jogos já terminados nem por jogos que só começam daqui a mais de 10 minutos
    const wait = (p) => p && (p.done || (p.s === 'NS' && p.k && p.k - Date.now() > 600000));
    const todo = afIds.filter((id) => !wait(aprev[id]));
    afIds.forEach((id) => { if (wait(aprev[id])) astate[id] = aprev[id]; });
    for (let i = 0; i < todo.length; i += 20) {
      let d; try { d = await afGet(env, '/fixtures?ids=' + todo.slice(i, i + 20).join('-'), { noRetry: true }); } catch (e) { todo.slice(i, i + 20).forEach((id) => { if (aprev[id]) astate[id] = aprev[id]; }); continue; }
      (d.response || []).forEach((f) => {
        const id = f.fixture.id, st = f.fixture.status.short, h = f.goals.home || 0, a = f.goals.away || 0, p = aprev[id];
        astate[id] = { s: st, h, a, k: f.fixture.timestamp ? f.fixture.timestamp * 1000 : 0, done: DONE.includes(st) };
        if (!p) return;
        const H = f.teams.home.name, A = f.teams.away.name, name = H + ' ' + h + '–' + a + ' ' + A, base = { afm: id };
        if (!AFL.includes(p.s) && !DONE.includes(p.s) && AFL.includes(st)) events.push({ ...base, title: '▶️ Começou: ' + H + ' – ' + A, body: (f.league && f.league.name ? f.league.name + ' · ' : '') + 'Acompanha nos Livescores' });
        if (h + a > p.h + p.a) {
          const g = (f.events || []).filter((x) => x.type === 'Goal').slice(-1)[0];
          events.push({ ...base, title: '⚽ Golo! ' + name, body: g && g.player && g.player.name ? g.player.name + (g.time && g.time.elapsed ? " (" + g.time.elapsed + (g.time.extra ? '+' + g.time.extra : '') + "')" : '') + (g.detail === 'Penalty' ? ', de penálti' : g.detail === 'Own Goal' ? ', na própria baliza' : '') : 'Vê o jogo nos Livescores' });
        }
        if (p.s !== 'HT' && st === 'HT') events.push({ ...base, title: '⏸️ Intervalo: ' + name, body: 'Estatísticas ao intervalo no apostamelhor' });
        if (!DONE.includes(p.s) && ['FT', 'AET', 'PEN'].includes(st)) events.push({ ...base, title: '🏁 Final: ' + name, body: 'Vê a ficha completa do jogo' });
      });
    }
    await kvSave('tick:afstate', astate, aprev);
  }
  if (events.length) {
    for (const [k, r] of subs) {
      for (const e of events) {
        if (e.afm ? !(r.afm || []).includes(e.afm) : !(r.matches.includes(e.mid) || r.teams.includes(e.hid) || r.teams.includes(e.aid) || r.comps.includes(e.c))) continue;
        const jid = e.afm ? 'a' + e.afm : e.mid;
        const msg = { title: e.title, body: e.body, url: (r.native ? '/app?jogo=' : '/?jogo=') + jid, tag: 'jogo-' + jid };
        const code = r.native ? await sendFcm(env, KV, r.token, msg).catch(() => 0) : await sendPush(KV, r.sub, msg);
        if (code === 404 || code === 410) { await KV.delete(k); dead++; break; }
        sent++;
      }
    }
  }
  return new Response(JSON.stringify({ ok: true, events: events.length, sent, dead }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
}
