// tiporaapp.com: o site da Tipora, servido pelo mesmo projeto. Os outros domínios seguem o caminho normal.
import { page, PRIVACY, SUPPORT, TERMS, RG, installPage, latestApk, PLAY_URL } from '../lib/tipora-web.js';
import { landing, LANGS } from '../lib/tipora-landing.js';
const HOST = 'tiporaapp.com';
const pickLang = (request, q) => {
  const l = (q || '').slice(0, 2).toLowerCase(); if (LANGS.includes(l)) return l;
  const al = (request.headers.get('accept-language') || '').toLowerCase();
  return ['pt', 'es', 'it', 'de'].find((x) => al.startsWith(x)) || 'en';
};
export async function onRequest(context) {
  const { request, env } = context, u = new URL(request.url), h = u.hostname;
  if (h === 'www.' + HOST) return Response.redirect('https://' + HOST + u.pathname + u.search, 301);
  if (h !== HOST) return context.next();
  const p = u.pathname.replace(/\/+$/, '') || '/';
  // O que é partilhado com o apostamelhor.pt (APIs das apostas, downloads, letras) segue como está
  if (/^\/(api|downloads|tp-fonts)\//.test(u.pathname)) return context.next();
  if (p === '/') return landing(pickLang(request, u.searchParams.get('lang')), env.TIPORA_PLAY_URL || PLAY_URL);
  if (p === '/app') {
    if (u.searchParams.get('apk') !== '1') return Response.redirect(env.TIPORA_PLAY_URL || PLAY_URL, 302); // ?apk=1 continua a dar o APK
    const apk = '/downloads/' + (await latestApk(env));
    if (u.searchParams.get('direct') === '1') return new Response(null, { status: 302, headers: { Location: apk, 'Cache-Control': 'no-store' } });
    return installPage(request, apk, u.searchParams.get('lang'), HOST);
  }
  if (p === '/privacy') return page('Privacy policy', PRIVACY.replace(/afiliados@apostamelhor\.pt/g, 'support@tiporaapp.com'), '/');
  if (p === '/terms') return page('Terms of use', TERMS, '/');
  if (p === '/responsible-gambling') return page('Responsible gambling', RG, '/');
  if (p === '/support') return page('Support', SUPPORT.replace(/afiliados@apostamelhor\.pt/g, 'support@tiporaapp.com'), '/');
  if (p === '/robots.txt') return new Response('User-agent: *\nAllow: /\nSitemap: https://' + HOST + '/sitemap.xml\n', { headers: { 'Content-Type': 'text/plain' } });
  if (p === '/sitemap.xml') return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ['/', ...LANGS.filter((l) => l !== 'en').map((l) => '/?lang=' + l), '/app', '/privacy', '/support', '/terms', '/responsible-gambling'].map((x) => '<url><loc>https://' + HOST + x.replace('&', '&amp;') + '</loc></url>').join('') + '</urlset>', { headers: { 'Content-Type': 'application/xml' } });
  if (p === '/favicon.ico') return Response.redirect('https://' + HOST + '/downloads/store/icon.png', 301);
  // Tudo o resto do apostamelhor.pt não existe neste domínio
  return Response.redirect('https://' + HOST + '/', 302);
}
