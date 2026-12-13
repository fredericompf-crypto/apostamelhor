// /api/push/subscribe — guarda (POST) ou apaga (DELETE) a subscrição de notificações e as preferências:
// teams: ids de equipas seguidas, matches: ids de jogos, comps: competições (ex. PPL), daily: jogo do dia
import { JSON_H } from '../../../lib/cf-shared.js';
import { subKey } from '../../../lib/webpush.js';
const bad = (m) => new Response(JSON.stringify({ ok: false, error: m }), { status: 400, headers: JSON_H });
const ids = (a, max) => (Array.isArray(a) ? a.filter((x) => Number.isInteger(x) && x > 0).slice(0, max) : []);
export async function onRequestPost({ request, env }) {
  env.PUSH = env.PUSH || env.DB;
  if (!env.PUSH) return bad('KV PUSH em falta');
  let b; try { b = await request.json(); } catch (e) { return bad('JSON inválido'); }
  const s = b && b.sub;
  if (!s || typeof s.endpoint !== 'string' || !/^https:\/\//.test(s.endpoint) || !s.keys || !s.keys.p256dh || !s.keys.auth) return bad('subscrição inválida');
  const comps = Array.isArray(b.comps) ? b.comps.filter((c) => /^[A-Z0-9]{2,4}$/.test(c)).slice(0, 12) : [];
  const rec = { sub: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }, teams: ids(b.teams, 40), matches: ids(b.matches, 60), afm: ids(b.afm, 60), comps, daily: !!b.daily, updated: new Date().toISOString() };
  await env.PUSH.put(await subKey(s.endpoint), JSON.stringify(rec));
  return new Response(JSON.stringify({ ok: true }), { headers: JSON_H });
}
export async function onRequestDelete({ request, env }) {
  env.PUSH = env.PUSH || env.DB;
  if (!env.PUSH) return bad('KV PUSH em falta');
  let b; try { b = await request.json(); } catch (e) { return bad('JSON inválido'); }
  if (!b || typeof b.endpoint !== 'string') return bad('endpoint em falta');
  await env.PUSH.delete(await subKey(b.endpoint));
  return new Response(JSON.stringify({ ok: true }), { headers: JSON_H });
}
