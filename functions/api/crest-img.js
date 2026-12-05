// /api/crest-img?id=503 — devolve o emblema do clube a partir do nosso domínio (cache de 30 dias)
export async function onRequestGet(context) {
  const u = new URL(context.request.url), id = u.searchParams.get('id') || '', ext = u.searchParams.get('e') === 'svg' ? 'svg' : 'png';
  if (!/^\d{1,6}$/.test(id)) return new Response('id inválido', { status: 400 });
  const r = await fetch('https://crests.football-data.org/' + id + '.' + ext, { cf: { cacheTtl: 2592000, cacheEverything: true } });
  if (!r.ok) return new Response('não encontrado', { status: 404 });
  return new Response(r.body, { headers: { 'Content-Type': r.headers.get('Content-Type') || (ext === 'svg' ? 'image/svg+xml' : 'image/png'), 'Cache-Control': 'public, max-age=2592000', 'Access-Control-Allow-Origin': '*' } });
}
