// Tipora em apostamelhor.pt/tipora/*: páginas públicas (privacidade, apoio) e instalação. O site principal da Tipora é tiporaapp.com (functions/_middleware.js).
import { page, PRIVACY, SUPPORT, installPage, latestApk, PLAY_URL } from '../../lib/tipora-web.js';
export async function onRequest({ request, env }) {
  const p = new URL(request.url).pathname.replace(/\/+$/, '');
  // Ligação usada nos canais de Telegram: loja da Google quando houver (TIPORA_PLAY_URL), até lá o APK mais recente
  if (p === '/tipora/app') {
    if (new URL(request.url).searchParams.get('apk') !== '1') return Response.redirect(env.TIPORA_PLAY_URL || PLAY_URL, 302);
    const apk = 'https://apostamelhor.pt/downloads/' + (await latestApk(env)), q = new URL(request.url).searchParams;
    if (q.get('direct') === '1') return new Response(null, { status: 302, headers: { Location: apk, 'Cache-Control': 'no-store' } });
    return installPage(request, apk, q.get('lang'));
  }
  if (p === '/tipora/privacy') return page('Privacy policy', PRIVACY);
  if (p === '/tipora/support' || p === '/tipora') return page('Support', SUPPORT);
  return new Response('Not found', { status: 404 });
}
