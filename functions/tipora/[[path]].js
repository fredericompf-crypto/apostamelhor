// Tipora: só as páginas públicas que as lojas exigem (privacidade e apoio). O resto da pasta (código da app, chave) nunca é servido.
const page = (title, body) => new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Tipora</title><style>body{margin:0;background:#F3F5F9;color:#0E1B2E;font:16px/1.6 -apple-system,Segoe UI,Roboto,sans-serif}main{max-width:720px;margin:0 auto;padding:32px 20px 60px}h1{font-size:28px}h2{font-size:18px;margin-top:28px}.logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:20px}.logo span{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:10px;background:#0E1B2E;color:#00C389}</style></head><body><main><div class="logo"><span>T</span>Tipora</div>${body}</main></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
const PRIVACY = `<h1>Privacy policy</h1><p>Last updated: 14 December 2026</p>
<p>Tipora is published by <b>Sunset Jungle, Unipessoal, Lda</b>, Rua dos Sabugueiros 1, 2755-118 Alcabideche, Portugal (contact: <a href="mailto:afiliados@apostamelhor.pt">afiliados@apostamelhor.pt</a>).</p>
<h2>What we collect</h2><p>Tipora does not ask you to create an account and does not collect your name, email, location, contacts or any other personal data. Your language and appearance choices are stored only on your device.</p>
<h2>Data sent to our servers</h2><p>To show the tips, the app downloads them from our server. Like any web request, this involves your IP address and basic technical information (device type, app version), which our hosting provider (Cloudflare) processes for security and delivery. We do not use this to identify you or build a profile, and we do not sell or share it.</p>
<h2 id="delete">Delete your data</h2><p>Tipora has no accounts and keeps no personal data. The only data linked to your device is the notification token held by Google Firebase. To delete it: turn off notifications in the app (Settings) or uninstall the app; the token stops working and is removed. You can also email <a href="mailto:afiliados@apostamelhor.pt">afiliados@apostamelhor.pt</a> with the subject «Delete my data» and we will confirm within 30 days. We keep only anonymous totals (number of installs per day and language).</p>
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
    const apk = 'https://apostamelhor.pt/downloads/' + f, q = new URL(request.url).searchParams;
    if (q.get('direct') === '1') return new Response(null, { status: 302, headers: { Location: apk, 'Cache-Control': 'no-store' } });
    return installPage(request, apk, q.get('lang'));
  }
  if (p === '/tipora/privacy') return page('Privacy policy', PRIVACY);
  if (p === '/tipora/support' || p === '/tipora') return page('Support', SUPPORT);
  return new Response('Not found', { status: 404 });
}

// Página de instalação: explica os passos (o Android pede autorização para instalar fora da loja) e, dentro do Instagram/Facebook/Telegram, manda abrir no Chrome
const IT = {
  en: ['Install Tipora', 'Free football tips every day', 'Download the app', 'Open in Chrome to install', 'You are inside another app (Instagram, Facebook…). It can\'t install apps: open this page in Chrome.', 'How to install', ['Tap «Download the app».', 'When it finishes, tap the file (or open it in Downloads).', 'If asked, allow «Install unknown apps» for Chrome, go back and tap Install.'], 'The app is safe: it has no ads and asks for no personal data. Soon on Google Play.', 'Only for Android phones. iPhone version coming soon.', 'Already have Telegram? Get the tips there:'],
  es: ['Instala Tipora', 'Pronósticos de fútbol gratis cada día', 'Descargar la app', 'Abrir en Chrome para instalar', 'Estás dentro de otra app (Instagram, Facebook…). Desde ahí no se pueden instalar apps: abre esta página en Chrome.', 'Cómo instalar', ['Toca «Descargar la app».', 'Al terminar, toca el archivo (o ábrelo en Descargas).', 'Si te lo pide, permite «Instalar apps desconocidas» para Chrome, vuelve y toca Instalar.'], 'La app es segura: sin anuncios y no pide datos personales. Pronto en Google Play.', 'Solo para Android. Versión para iPhone muy pronto.', '¿Tienes Telegram? Recibe los pronósticos allí:'],
  it: ['Installa Tipora', 'Pronostici di calcio gratis ogni giorno', 'Scarica l\'app', 'Apri in Chrome per installare', 'Sei dentro un\'altra app (Instagram, Facebook…). Da lì non si possono installare app: apri questa pagina in Chrome.', 'Come installare', ['Tocca «Scarica l\'app».', 'Alla fine, tocca il file (o aprilo in Download).', 'Se richiesto, consenti «Installa app sconosciute» per Chrome, torna indietro e tocca Installa.'], 'L\'app è sicura: niente pubblicità e nessun dato personale. Presto su Google Play.', 'Solo per Android. Versione iPhone in arrivo.', 'Hai Telegram? Ricevi i pronostici lì:'],
  de: ['Tipora installieren', 'Jeden Tag kostenlose Fußballtipps', 'App herunterladen', 'In Chrome öffnen zum Installieren', 'Du bist in einer anderen App (Instagram, Facebook…). Dort kann man keine Apps installieren: öffne diese Seite in Chrome.', 'So installierst du', ['Tippe auf «App herunterladen».', 'Danach tippe auf die Datei (oder öffne sie unter Downloads).', 'Falls gefragt, erlaube «Unbekannte Apps installieren» für Chrome, geh zurück und tippe auf Installieren.'], 'Die App ist sicher: keine Werbung, keine persönlichen Daten. Bald bei Google Play.', 'Nur für Android. iPhone-Version folgt.', 'Du hast Telegram? Hol dir die Tipps dort:'],
  pt: ['Instala a Tipora', 'Apostas de futebol grátis todos os dias', 'Descarregar a app', 'Abrir no Chrome para instalar', 'Estás dentro de outra app (Instagram, Facebook…). Daí não se instalam apps: abre esta página no Chrome.', 'Como instalar', ['Toca em «Descarregar a app».', 'No fim, toca no ficheiro (ou abre-o nas Transferências).', 'Se pedir, permite «Instalar apps desconhecidas» para o Chrome, volta atrás e toca em Instalar.'], 'A app é segura: sem anúncios e não pede dados pessoais. Em breve na Google Play.', 'Só para Android. Versão para iPhone em breve.', 'Tens Telegram? Recebe as apostas lá:']
};
const TGL = { en: 'tiporatipsapp', es: 'tiporaes', it: 'tiporait', de: 'tiporade', pt: 'tiporapt' };
function installPage(request, apk, ql) {
  const ua = request.headers.get('user-agent') || '', al = (request.headers.get('accept-language') || '').toLowerCase();
  let l = (ql || '').slice(0, 2); if (!IT[l]) l = ['pt', 'es', 'it', 'de'].find((x) => al.startsWith(x)) || 'en';
  const T = IT[l], inApp = /Instagram|FBAN|FBAV|FB_IAB|Telegram|; wv\)/i.test(ua), ios = /iPhone|iPad/i.test(ua), android = /Android/i.test(ua);
  const here = 'apostamelhor.pt/tipora/app?lang=' + l;
  const chrome = 'intent://' + here + '#Intent;scheme=https;package=com.android.chrome;end';
  const btn = (href, txt, alt) => '<a href="' + href + '" style="display:block;text-align:center;background:' + (alt ? '#fff;color:#2D5BFF;border:2px solid #2D5BFF' : '#2D5BFF;color:#fff') + ';font-weight:800;font-size:20px;padding:18px;border-radius:16px;text-decoration:none;margin:14px 0">' + txt + '</a>';
  let body = '<div style="background:#13213C;color:#fff;border-radius:22px;padding:26px 22px;margin:18px 0"><div style="font-weight:800;font-size:30px;line-height:1.1">' + T[0] + '</div><div style="opacity:.85;margin-top:6px">' + T[1] + '</div></div>';
  if (ios) body += '<p><b>' + T[8] + '</b></p>';
  else {
    if (inApp && android) body += '<p style="background:#FFF4D6;border-radius:12px;padding:12px 14px">' + T[4] + '</p>' + btn(chrome, '🌐 ' + T[3]) + btn('/tipora/app?direct=1', '⬇️ ' + T[2], true);
    else body += btn('/tipora/app?direct=1', '⬇️ ' + T[2]);
    body += '<h2>' + T[5] + '</h2><ol>' + T[6].map((x) => '<li style="margin:6px 0">' + x + '</li>').join('') + '</ol><p style="color:#4A5568;font-size:14px">' + T[7] + '</p>';
  }
  body += '<p style="margin-top:26px">' + T[9] + ' <a href="https://t.me/' + TGL[l] + '">t.me/' + TGL[l] + '</a></p><p style="color:#8A94A6;font-size:13px">18+ · ' + ['en', 'es', 'it', 'de', 'pt'].map((x) => x === l ? '<b>' + x.toUpperCase() + '</b>' : '<a href="/tipora/app?lang=' + x + '">' + x.toUpperCase() + '</a>').join(' · ') + '</p>';
  const r = page(T[0], body); r.headers.set('Cache-Control', 'no-store'); return r;
}
