// /api/push/native — tokens das notificações da app nativa (Firebase Cloud Messaging, iOS e Android).
// POST guarda o token e as preferências (equipas, jogos, competições); DELETE apaga.
import { JSON_H } from '../../../lib/cf-shared.js';
const bad = (m) => new Response(JSON.stringify({ ok: false, error: m }), { status: 400, headers: JSON_H });
const ids = (a, max) => (Array.isArray(a) ? a.filter((x) => Number.isInteger(x) && x > 0).slice(0, max) : []);
export async function natKey(token) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return 'nat:' + [...new Uint8Array(h)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
}
export async function onRequestPost({ request, env }) {
  const KV = env.PUSH || env.DB; if (!KV) return bad('KV em falta');
  let b; try { b = await request.json(); } catch (e) { return bad('JSON inválido'); }
  if (!b || typeof b.token !== 'string' || b.token.length < 20 || b.token.length > 4096) return bad('token inválido');
  const comps = Array.isArray(b.comps) ? b.comps.filter((c) => /^[A-Z0-9]{2,4}$/.test(c)).slice(0, 12) : [];
  const rec = { token: b.token, platform: b.platform === 'ios' ? 'ios' : 'android', teams: ids(b.teams, 40), matches: ids(b.matches, 60), afm: ids(b.afm, 60), comps, daily: !!b.daily, updated: new Date().toISOString() };
  await KV.put(await natKey(b.token), JSON.stringify(rec));
  return new Response(JSON.stringify({ ok: true }), { headers: JSON_H });
}
export async function onRequestDelete({ request, env }) {
  const KV = env.PUSH || env.DB; if (!KV) return bad('KV em falta');
  let b; try { b = await request.json(); } catch (e) { return bad('JSON inválido'); }
  if (!b || typeof b.token !== 'string') return bad('token em falta');
  await KV.delete(await natKey(b.token));
  return new Response(JSON.stringify({ ok: true }), { headers: JSON_H });
}
