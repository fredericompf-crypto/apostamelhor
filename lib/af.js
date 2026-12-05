// API-Football (api-sports.io v3). A chave fica na variável API_FOOTBALL_KEY da Cloudflare.
import { JSON_H } from './cf-shared.js';
export const AF = 'https://v3.football.api-sports.io';
export async function afGet(env, path) {
  const r = await fetch(AF + path, { headers: { 'x-apisports-key': env.API_FOOTBALL_KEY } });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d) throw new Error(path + ' -> ' + r.status);
  const errs = d.errors && (Array.isArray(d.errors) ? d.errors.length : Object.keys(d.errors).length);
  if (errs) throw new Error(path + ' -> ' + JSON.stringify(d.errors));
  return d;
}
export const noKey = () => new Response(JSON.stringify({ ok: false, error: 'API_FOOTBALL_KEY em falta' }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
export async function cachedJSON(context, keyPath, ttl, build) {
  const cache = caches.default, key = new Request(new URL(context.request.url).origin + keyPath);
  const hit = await cache.match(key);
  if (hit) return hit;
  try {
    const body = await build();
    const res = new Response(JSON.stringify(body), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=' + ttl } });
    context.waitUntil(cache.put(key, res.clone()));
    return res;
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e.message || e) }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  }
}
