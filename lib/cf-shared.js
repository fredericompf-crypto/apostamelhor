// Funções do Cloudflare Pages: pedidos à football-data.org com cache na rede da Cloudflare.
export const API = 'https://api.football-data.org/v4';
// Mudar este número obriga a recalcular as respostas guardadas em cache
export const CACHE_VER = 2;
export const JSON_H = { 'Content-Type': 'application/json; charset=utf-8' };

// Devolve a resposta guardada em cache se ainda for válida; senão calcula, guarda e devolve.
export async function cached(context, ttlSeconds, build) {
  const cache = caches.default;
  const key = new Request(new URL(context.request.url).origin + new URL(context.request.url).pathname + '?v=' + CACHE_VER, { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) return hit;
  const { body, ok } = await build();
  const res = new Response(JSON.stringify(body), {
    headers: { ...JSON_H, 'Cache-Control': 'public, max-age=' + (ok ? ttlSeconds : 300) }
  });
  if (ok) context.waitUntil(cache.put(key, res.clone()));
  return res;
}
