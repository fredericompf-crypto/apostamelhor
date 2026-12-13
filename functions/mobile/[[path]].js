// Os ficheiros do projeto da app (código, chave de assinatura) não são páginas do site: nunca são servidos
export async function onRequest() { return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } }); }
