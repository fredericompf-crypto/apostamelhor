// API-Football (api-sports.io v3). A chave fica na variável API_FOOTBALL_KEY da Cloudflare.
import { JSON_H } from './cf-shared.js';
export const AF = 'https://v3.football.api-sports.io';
export async function afGet(env, path, opt) {
  for (let tries = 0; ; tries++) {
    // Com o servidor de IP fixo (AF_PROXY_URL) os pedidos deixam de sair pelos IPs partilhados da Cloudflare
    const base = env.AF_PROXY_URL ? env.AF_PROXY_URL.replace(/\/$/, '') : AF;
    const hdr = { 'x-apisports-key': env.API_FOOTBALL_KEY };
    if (env.AF_PROXY_URL) hdr['X-Proxy-Token'] = env.AF_PROXY_TOKEN || '';
    const r = await fetch(base + path, { headers: hdr });
    const d = await r.json().catch(() => null);
    afGet.lastHeaders = { minLimit: r.headers.get('X-RateLimit-Limit'), minLeft: r.headers.get('X-RateLimit-Remaining'), dayLimit: r.headers.get('x-ratelimit-requests-limit'), dayLeft: r.headers.get('x-ratelimit-requests-remaining'), status: r.status };
    const errs = d && d.errors && (Array.isArray(d.errors) ? d.errors.length : Object.keys(d.errors).length);
    // Plano grátis: poucos pedidos por minuto. Se o limite for atingido, espera e tenta outra vez
    const rate = (r.status === 429) || (errs && JSON.stringify(d.errors).indexOf('rateLimit') >= 0);
    if (rate && tries < 1 && !(opt && opt.noRetry)) { await new Promise((ok) => setTimeout(ok, 15000)); continue; }
    if (!r.ok || !d) throw new Error(path + ' -> ' + r.status);
    if (errs) throw new Error(path + ' -> ' + JSON.stringify(d.errors) + ' ' + JSON.stringify(afGet.lastHeaders));
    return d;
  }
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
