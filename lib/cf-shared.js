// Funções do Cloudflare Pages: pedidos à football-data.org com cache na rede da Cloudflare.
export const API = 'https://api.football-data.org/v4';
// Mudar este número obriga a recalcular as respostas guardadas em cache
export const CACHE_VER = 4;
// CORS aberto para leitura: a pré-visualização da app no Claude e a app Android também leem estes dados
export const JSON_H = { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' };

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

// Pedido à football-data.org. O plano Deep Data permite "desdobrar" golos, cartões, substituições e onzes nas listas de jogos.
export const UNFOLD = { 'X-Unfold-Goals': 'true', 'X-Unfold-Bookings': 'true', 'X-Unfold-Subs': 'true', 'X-Unfold-Lineups': 'true' };
export async function fdGet(token, path, extra) {
  const r = await fetch(API + path, { headers: { 'X-Auth-Token': token, ...(extra || {}) } });
  if (!r.ok) throw new Error(path + ' -> ' + r.status);
  return r.json();
}
const CARD = { YELLOW: 'Y', RED: 'R', YELLOW_RED: 'YR', YELLOW_RED_CARD: 'YR', RED_CARD: 'R', YELLOW_CARD: 'Y' };
// Golos e cartões compactos de um jogo: lado 0 = casa, 1 = fora
export function events(m) {
  const hid = m.homeTeam && m.homeTeam.id;
  const side = (t) => (t && t.id === hid ? 0 : 1);
  const goals = (m.goals || []).map((g) => [g.minute, g.injuryTime || 0, side(g.team), g.scorer ? g.scorer.name : '', g.assist ? g.assist.name : '', g.type || 'REGULAR']);
  const cards = (m.bookings || []).map((b) => [b.minute, side(b.team), b.player ? b.player.name : '', CARD[b.card] || b.card]);
  return { goals, cards };
}
