/* apostamelhor.pt — consentimento de cookies (RGPD) e medição de anúncios (Pixel da Meta).
   Nada de medição é carregado antes de a pessoa aceitar. A escolha fica guardada neste browser. */
(function () {
  var PIXEL_ID = ''; // ID do Pixel da Meta: preencher quando existir
  var KEY = 'am_consent_v1';
  var q = [];
  window.amTrack = function (ev, params) { if (window.fbq) window.fbq('track', ev, params || {}); else q.push([ev, params]); };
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
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Cookies');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;max-width:560px;margin:0 auto;background:#14181F;color:#fff;border-radius:16px;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.35);font:14px/1.45 Inter,system-ui,sans-serif';
    d.innerHTML = '<div style="margin-bottom:10px">Usamos cookies para medir visitas e a eficácia dos nossos anúncios. Só os ativamos se aceitares. <a href="/privacidade" style="color:#C6F432">Saber mais</a></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end"><button data-c="0" style="min-height:40px;padding:0 16px;border-radius:10px;border:1px solid #3A4250;background:transparent;color:#fff;font-weight:700;cursor:pointer">Recusar</button>' +
      '<button data-c="1" style="min-height:40px;padding:0 16px;border-radius:10px;border:0;background:#C6F432;color:#0E1116;font-weight:800;cursor:pointer">Aceitar</button></div>';
    d.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var ok = b.getAttribute('data-c') === '1'; set(ok ? 'yes' : 'no'); d.remove(); if (ok) loadPixel(); });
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
  function start() { if (EMB) return; var c = get(); if (c === 'yes') loadPixel(); else if (c !== 'no') banner(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
