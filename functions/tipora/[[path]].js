// Tipora: só as páginas públicas que as lojas exigem (privacidade e apoio). O resto da pasta (código da app, chave) nunca é servido.
const page = (title, body) => new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Tipora</title><style>body{margin:0;background:#F3F5F9;color:#0E1B2E;font:16px/1.6 -apple-system,Segoe UI,Roboto,sans-serif}main{max-width:720px;margin:0 auto;padding:32px 20px 60px}h1{font-size:28px}h2{font-size:18px;margin-top:28px}.logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:20px}.logo span{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:10px;background:#0E1B2E;color:#00C389}</style></head><body><main><div class="logo"><span>T</span>Tipora</div>${body}</main></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
const PRIVACY = `<h1>Privacy policy</h1><p>Last updated: 14 December 2026</p>
<p>Tipora is published by <b>Sunset Jungle, Unipessoal, Lda</b>, Rua dos Sabugueiros 1, 2755-118 Alcabideche, Portugal (contact: <a href="mailto:afiliados@apostamelhor.pt">afiliados@apostamelhor.pt</a>).</p>
<h2>What we collect</h2><p>Tipora does not ask you to create an account and does not collect your name, email, location, contacts or any other personal data. Your language and appearance choices are stored only on your device.</p>
<h2>Data sent to our servers</h2><p>To show the tips, the app downloads them from our server. Like any web request, this involves your IP address and basic technical information (device type, app version), which our hosting provider (Cloudflare) processes for security and delivery. We do not use this to identify you or build a profile, and we do not sell or share it.</p>
<h2>Notifications</h2><p>If you allow notifications, the app receives a push token from Google Firebase Cloud Messaging and subscribes to the topic of your language, so we can tell you when the day's tips are out. We do not link this token to you, and you can turn notifications off at any time in the app's Settings or in your phone's settings. To ask us to delete any data, write to the email above.</p>
<h2>Advertising and tracking</h2><p>This version of Tipora contains no advertising and no third-party tracking.</p>
<h2>Children</h2><p>Tipora is for adults aged 18 or over only.</p>
<h2>Your rights</h2><p>Under the GDPR you may ask us about any data we hold, and ask for it to be corrected or deleted, by writing to the address above. You can also complain to the Portuguese data protection authority (CNPD).</p>
<h2>Gambling</h2><p>Tipora provides football tips for information and entertainment. It does not take bets. Please gamble responsibly and only with licensed operators.</p>`;
const SUPPORT = `<h1>Support</h1><p>Questions, problems or suggestions about Tipora? Write to <a href="mailto:afiliados@apostamelhor.pt">afiliados@apostamelhor.pt</a> and we will reply within 2 working days.</p><p>Tipora is published by Sunset Jungle, Unipessoal, Lda, Rua dos Sabugueiros 1, 2755-118 Alcabideche, Portugal.</p><p><b>18+</b> · Gamble responsibly. If gambling is causing you problems, seek help from your local support service.</p>`;
export async function onRequest({ request, env }) {
  const p = new URL(request.url).pathname.replace(/\/+$/, '');
  // Ligação usada nos canais de Telegram: loja da Google quando houver (TIPORA_PLAY_URL), até lá o APK
  // Leva sempre ao APK mais recente, com o número da versão no nome (assim nenhum telemóvel usa uma cópia antiga)
  if (p === '/tipora/app') {
    if (env.TIPORA_PLAY_URL) return Response.redirect(env.TIPORA_PLAY_URL, 302);
    let f = 'tipora.apk';
    try { const r = await env.ASSETS.fetch(new Request('https://apostamelhor.pt/downloads/tipora-latest.txt')); if (r.ok) { const t = (await r.text()).trim(); if (/^tipora-\d+\.apk$/.test(t)) f = t; } } catch (e) {}
    return new Response(null, { status: 302, headers: { Location: 'https://apostamelhor.pt/downloads/' + f, 'Cache-Control': 'no-store' } });
  }
  if (p === '/tipora/privacy') return page('Privacy policy', PRIVACY);
  if (p === '/tipora/support' || p === '/tipora') return page('Support', SUPPORT);
  return new Response('Not found', { status: 404 });
}
