(function () {
  // ===== Modo claro / escuro / automático (escolha guardada neste aparelho em «am_theme») =====
  var TK = 'am_theme', D = document.documentElement;
  var CSS = 'html.am-dark{filter:invert(1) hue-rotate(180deg);background:#fff}' +
    'html.am-dark img,html.am-dark video,html.am-dark canvas,html.am-dark picture,html.am-dark iframe,html.am-dark .am-noinv{filter:invert(1) hue-rotate(180deg)}';
  function getT() { try { return localStorage.getItem(TK) || 'light'; } catch (e) { return 'light'; } }
  function dark(m) { return m === 'dark' || (m === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); }
  function apply() {
    if (!document.getElementById('am-theme-css')) { var st = document.createElement('style'); st.id = 'am-theme-css'; st.textContent = CSS; (document.head || D).appendChild(st); }
    var on = dark(getT()); D.classList.toggle('am-dark', on);
    var mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.setAttribute('content', on ? '#0E1116' : '#14181F');
    try { var C = window.Capacitor, SB = C && C.Plugins && C.Plugins.StatusBar; if (SB && C.isNativePlatform && C.isNativePlatform() && /^\/app/.test(location.pathname)) { SB.setStyle({ style: on ? 'DARK' : 'LIGHT' }).catch(function () {}); if (SB.setBackgroundColor) SB.setBackgroundColor({ color: on ? '#0E1116' : '#FFFFFF' }).catch(function () {}); } } catch (e) {}
    var lk = document.getElementById('am-theme-link'); if (lk) lk.textContent = on ? '☀️ Modo claro' : '🌙 Modo escuro';
  }
  window.amTheme = {
    get: getT, isDark: function () { return dark(getT()); },
    set: function (m) { try { localStorage.setItem(TK, m); } catch (e) {} apply(); try { window.dispatchEvent(new Event('amtheme')); } catch (e) {} }
  };
  apply();
  if (window.matchMedia) try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', apply); } catch (e) {}
  window.addEventListener('storage', function (e) { if (e.key === TK) apply(); });
  // Novas páginas desenhadas depois (React) podem trocar o <html>: volta a aplicar
  setTimeout(apply, 500); setTimeout(apply, 2000);
  // Ligação «Modo escuro» no rodapé das páginas do site (a app tem a escolha no menu «Mais»)
  function footLink() {
    if (/^\/app/.test(location.pathname) || document.getElementById('am-theme-link')) return;
    var f = document.querySelector('footer'); if (!f) return;
    var a = document.createElement('button'); a.id = 'am-theme-link'; a.type = 'button';
    a.style.cssText = 'display:inline-block;margin:10px auto 0;min-height:40px;padding:0 16px;border-radius:999px;border:1px solid #D5DAE1;background:#FFFFFF;color:#14181F;font:600 13px Inter,system-ui,sans-serif;cursor:pointer';
    a.addEventListener('click', function () { window.amTheme.set(dark(getT()) ? 'light' : 'dark'); });
    var tg = document.createElement('a'); tg.href = 'https://t.me/apostamelhor'; tg.target = '_blank'; tg.rel = 'noopener'; tg.textContent = '✈️ Segue-nos no Telegram';
    tg.style.cssText = 'display:inline-flex;align-items:center;margin:10px 6px 0;min-height:40px;padding:0 16px;border-radius:999px;background:#229ED9;color:#FFFFFF;font:700 13px Inter,system-ui,sans-serif;text-decoration:none';
    var w = document.createElement('div'); w.style.cssText = 'text-align:center'; w.appendChild(tg); w.appendChild(a); f.appendChild(w); apply();
  }
  setTimeout(footLink, 800); setTimeout(footLink, 3000);
})();
/* apostamelhor.pt — consentimento de cookies (RGPD) e medição de anúncios (Pixel da Meta, Google Analytics e Google Ads).
   Nada de medição é carregado antes de a pessoa aceitar. A escolha fica guardada neste browser. */
(function () {
  var PIXEL_ID = ''; // ID do Pixel da Meta: preencher quando existir
  var GA_ID = '';     // Google Analytics 4 (G-XXXXXXXXXX): preencher quando existir
  var ADS_ID = '';    // Google Ads (AW-XXXXXXXXX): preencher quando existir
  var ADS_LEAD = '';  // etiqueta da conversão «clique numa casa» no Google Ads (AW-XXXXXXXXX/xxxxxxxx)
  var KEY = 'am_consent_v1';
  var q = [], gq = [];
  function gEvent(ev, params) {
    var name = ev === 'Lead' ? 'generate_lead' : ev === 'CompleteRegistration' ? 'sign_up' : ev.toLowerCase();
    window.gtag('event', name, params || {});
    if (ev === 'Lead' && ADS_LEAD) window.gtag('event', 'conversion', { send_to: ADS_LEAD });
  }
  window.amTrack = function (ev, params) {
    if (window.fbq) window.fbq('track', ev, params || {}); else q.push([ev, params]);
    if (window.gtag && (GA_ID || ADS_ID)) gEvent(ev, params); else gq.push([ev, params]);
  };
  function loadGoogle() {
    if (!(GA_ID || ADS_ID) || window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' });
    window.gtag('js', new Date());
    if (GA_ID) window.gtag('config', GA_ID);
    if (ADS_ID) window.gtag('config', ADS_ID);
    var t = document.createElement('script'); t.async = true; t.src = 'https://www.googletagmanager.com/gtag/js?id=' + (GA_ID || ADS_ID);
    document.head.appendChild(t);
    gq.forEach(function (x) { gEvent(x[0], x[1]); }); gq = [];
  }
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function loadPixel() {
    if (!PIXEL_ID || window.fbq) return;
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', PIXEL_ID); window.fbq('track', 'PageView');
    q.forEach(function (x) { window.fbq('track', x[0], x[1] || {}); }); q = [];
  }
  // Cliques para as casas de apostas (links externos) contam como «Lead»
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    try { var u = new URL(a.href, location.href); if (/^https?:$/.test(u.protocol) && u.hostname.indexOf('apostamelhor') < 0 && u.hostname.indexOf('claude') < 0) window.amTrack('Lead', { content_name: u.hostname }); } catch (err) {}
  }, true);
  function banner() {
    var d = document.createElement('div');
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Cookies'); d.className = 'am-noinv';
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;max-width:560px;margin:0 auto;background:#14181F;color:#fff;border-radius:16px;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.35);font:14px/1.45 Inter,system-ui,sans-serif';
    d.innerHTML = '<div style="margin-bottom:10px">Usamos cookies para medir visitas e a eficácia dos nossos anúncios. Só os ativamos se aceitares. <a href="/privacidade" style="color:#C6F432">Saber mais</a></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end"><button data-c="0" style="min-height:40px;padding:0 16px;border-radius:10px;border:1px solid #3A4250;background:transparent;color:#fff;font-weight:700;cursor:pointer">Recusar</button>' +
      '<button data-c="1" style="min-height:40px;padding:0 16px;border-radius:10px;border:0;background:#C6F432;color:#0E1116;font-weight:800;cursor:pointer">Aceitar</button></div>';
    d.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var ok = b.getAttribute('data-c') === '1'; set(ok ? 'yes' : 'no'); d.remove(); if (ok) { loadPixel(); loadGoogle(); } });
    document.body.appendChild(d);
  }
  // Página aberta dentro da app (apostamelhor.pt/app): sem cabeçalho/rodapé do site; links para fora abrem no browser da app
  var EMB = false;
  try { EMB = window.self !== window.top && window.top.location.origin === location.origin && /^\/app/.test(window.top.location.pathname); } catch (e) {}
  if (EMB) {
    var st = document.createElement('style');
    st.textContent = 'body>header,body header:first-of-type,body footer,.amnav,header.top{display:none!important}html,body{background:#F2F4F7!important}';
    (document.head || document.documentElement).appendChild(st);
    var PAGES = /^\/(bonus|casas|casinos|escola|ferramentas|sobre|privacidade|prognosticos)(\/|\.html|$)/;
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if (!a) return;
      var u; try { u = new URL(a.getAttribute('href'), location.href); } catch (er) { return; }
      if (!/^https?:$/.test(u.protocol)) return;
      if (u.origin !== location.origin) { e.preventDefault(); e.stopPropagation(); window.top.postMessage({ amOpen: u.href }, location.origin); return; }
      if (!PAGES.test(u.pathname)) { e.preventDefault(); e.stopPropagation(); window.top.postMessage({ amHome: 1 }, location.origin); }
    }, true);
  }
  window.amCookies = function () { set(''); banner(); }; // para reabrir a escolha (ex.: link no rodapé)
  function start() { if (EMB) return; var c = get(); if (c === 'yes') { loadPixel(); loadGoogle(); } else if (c !== 'no') banner(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
// Convite para o canal de Telegram: aparece uma só vez, ao fim de 25 s de visita, só no site (não na app nem dentro dela),
// e nunca por cima da escolha dos cookies. Fecha e não volta; se clicar em «Seguir», também não volta.
(function () {
  try {
    if (window.self !== window.top) return;
    var C = window.Capacitor; if (C && C.isNativePlatform && C.isNativePlatform()) return;
    if (/^\/(app|tipora|admin)/.test(location.pathname)) return;
    if (localStorage.getItem('am_tg_inv')) return;
    if (!localStorage.getItem('am_consent_v1')) return; // primeiro a escolha dos cookies, só na visita seguinte o convite
  } catch (e) { return; }
  setTimeout(function () {
    var d = document.createElement('div'); d.className = 'am-noinv'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Canal de Telegram');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:max(12px,env(safe-area-inset-bottom));z-index:2147483000;max-width:420px;margin:0 auto;background:#229ED9;color:#fff;border-radius:16px;padding:14px 14px 14px 16px;display:flex;gap:12px;align-items:center;box-shadow:0 10px 30px rgba(0,0,0,.25);font:14px/1.35 Inter,system-ui,sans-serif';
    d.innerHTML = '<div style="flex:1;min-width:0"><b style="display:block;font-size:15px">Apostas do dia no Telegram</b>De manhã as apostas, à noite os resultados. Grátis.</div>' +
      '<a href="https://t.me/apostamelhor" target="_blank" rel="noopener" style="background:#fff;color:#229ED9;font-weight:800;border-radius:99px;padding:9px 15px;text-decoration:none;white-space:nowrap">Seguir</a>' +
      '<button type="button" aria-label="Fechar" style="background:none;border:0;color:#fff;font-size:22px;line-height:1;padding:4px;cursor:pointer">×</button>';
    var close = function () { try { localStorage.setItem('am_tg_inv', String(Date.now())); } catch (e) {} d.remove(); };
    d.querySelector('button').onclick = close; d.querySelector('a').addEventListener('click', close);
    document.body.appendChild(d);
  }, 25000);
})();
// Origem dos registos: no registo (email ou Google), o site junta de onde a pessoa veio (utm, site anterior, página de entrada, app).
// A primeira visita só fica guardada neste browser se a pessoa aceitou os cookies; sem isso, envia só a visita atual.
(function () {
  function now() {
    var sp = new URLSearchParams(location.search), r = '';
    try { r = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
    if (r.indexOf('apostamelhor') >= 0) r = '';
    return { s: sp.get('utm_source') || (sp.get('gclid') ? 'google' : sp.get('fbclid') ? 'facebook' : sp.get('ttclid') ? 'tiktok' : ''), m: sp.get('utm_medium') || (sp.get('gclid') || sp.get('fbclid') || sp.get('ttclid') ? 'cpc' : ''), c: sp.get('utm_campaign') || '', r: r, l: location.pathname };
  }
  var cur = now(), K = 'am_src_v1';
  try { if (localStorage.getItem('am_consent_v1') === 'yes' && !localStorage.getItem(K)) localStorage.setItem(K, JSON.stringify(cur)); } catch (e) {}
  function origin() {
    var o = null; try { o = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) {}
    o = o || cur;
    var C = window.Capacitor, app = false;
    try { app = !!(C && C.isNativePlatform && C.isNativePlatform()) || window.self !== window.top && /^\/app/.test(window.top.location.pathname); } catch (e) {}
    o.app = app || /^\/app/.test(location.pathname);
    return o;
  }
  var f = window.fetch; if (!f) return;
  window.fetch = function (url, opt) {
    try {
      var u = typeof url === 'string' ? url : url && url.url;
      if (u && /\/api\/auth\/(register|google)(\?|$)/.test(u) && opt && typeof opt.body === 'string') {
        var b = JSON.parse(opt.body); b.src = origin(); opt = Object.assign({}, opt, { body: JSON.stringify(b) });
      }
    } catch (e) {}
    return f.apply(this, [url, opt]);
  };
})();
