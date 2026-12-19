// Landing page de tiporaapp.com: apresenta a app, mostra as apostas de hoje e o histórico em direto, e leva ao download
const L = {
  en: { t: 'Tipora · Free football tips every day', d: 'Free daily football tips with every result on the record, wins and losses. Live scores, match stats and a notification when the tips are out.',
    h1: ['Football tips.', 'Every day.', 'Free.'], sub: 'Up to 15 tips a day, posted before kick-off and never edited. Every result stays on the record: the wins and the losses.',
    dl: 'Download for Android', play: 'Get it on Google Play', ios: 'iPhone version coming soon', desk: 'Open tiporaapp.com on your Android phone to install.',
    today: "Today's tips", none: "No tips yet today: with the current odds, no game has enough value. We keep checking until kick-off.", more: '+{n} more in the app', ko: 'Kick-off', live: 'Live',
    recH: 'Every result stays on the record', recS: 'Since {d}, at 10 units a tip. Nothing deleted, nothing edited.', profit: 'Profit', hit: 'Hit rate', tips: 'Tips settled', days: 'Day by day',
    yest: 'Latest results', won: 'Won', lost: 'Lost', u: 'u',
    f: [['Live scores and stats', 'Follow every tip as it plays: score, events, possession, shots and xG.'], ['A ping when the tips are out', 'One notification a day, the moment the tips are published. Turn it off any time.'], ['The Snowball', 'One bet a day at 2.00 or more. Each win rolls into the next. Four in a row banks it.']],
    tg: 'Prefer Telegram? Tips every morning, results every night.', foot: 'Tipora publishes football tips for information and entertainment. It does not take bets and has no links to bookmakers. Tips are not guarantees. 18+ only: bet only what you can afford to lose.', help: 'Help: begambleaware.org', priv: 'Privacy', sup: 'Support', lang: 'Language',
    m: { 1: '{h} to win', 2: '{a} to win', X: 'Draw', '1X': '{h} or draw', X2: '{a} or draw', 12: '{h} or {a}', O15: 'Over 1.5 goals', U15: 'Under 1.5 goals', O25: 'Over 2.5 goals', U25: 'Under 2.5 goals', O35: 'Over 3.5 goals', U35: 'Under 3.5 goals', BTTSY: 'Both teams to score', BTTSN: 'Not both to score' } },
  pt: { t: 'Tipora · Apostas de futebol grátis todos os dias', d: 'Apostas de futebol grátis todos os dias, com todos os resultados à vista, ganhas e perdidas. Resultados ao vivo, estatísticas e aviso quando saem as apostas.',
    h1: ['Apostas de futebol.', 'Todos os dias.', 'Grátis.'], sub: 'Até 15 apostas por dia, publicadas antes do jogo e nunca alteradas. Todos os resultados ficam à vista: as ganhas e as perdidas.',
    dl: 'Descarregar para Android', play: 'Disponível no Google Play', ios: 'Versão para iPhone em breve', desk: 'Abre tiporaapp.com no teu telemóvel Android para instalar.',
    today: 'Apostas de hoje', none: 'Ainda não há apostas hoje: com as odds de agora, nenhum jogo tem valor suficiente. Continuamos a procurar até ao início dos jogos.', more: '+{n} na app', ko: 'Início', live: 'Ao vivo',
    recH: 'Todos os resultados ficam à vista', recS: 'Desde {d}, a 10 unidades por aposta. Nada apagado, nada alterado.', profit: 'Lucro', hit: 'Acerto', tips: 'Apostas fechadas', days: 'Dia a dia',
    yest: 'Últimos resultados', won: 'Ganha', lost: 'Perdida', u: 'u',
    f: [['Resultados e estatísticas ao vivo', 'Acompanha cada aposta durante o jogo: resultado, lances, posse, remates e xG.'], ['Aviso quando saem as apostas', 'Uma notificação por dia, assim que as apostas são publicadas. Desligas quando quiseres.'], ['A Bola de neve', 'Uma aposta por dia com odd de 2,00 ou mais. Cada vitória passa para a seguinte. Quatro seguidas fecham a bola.']],
    tg: 'Preferes o Telegram? Apostas de manhã, resultados à noite.', foot: 'A Tipora publica dicas de futebol para informação e entretenimento. Não aceita apostas nem tem ligações a casas de apostas. As dicas não são garantias. Só para maiores de 18: aposta apenas o que podes perder.', help: 'Ajuda: jogoresponsavel.pt', priv: 'Privacidade', sup: 'Apoio', lang: 'Língua',
    m: { 1: 'Vitória {h}', 2: 'Vitória {a}', X: 'Empate', '1X': '{h} ou empate', X2: '{a} ou empate', 12: '{h} ou {a}', O15: 'Mais de 1,5 golos', U15: 'Menos de 1,5 golos', O25: 'Mais de 2,5 golos', U25: 'Menos de 2,5 golos', O35: 'Mais de 3,5 golos', U35: 'Menos de 3,5 golos', BTTSY: 'Ambas marcam', BTTSN: 'Não marcam ambas' } },
  es: { t: 'Tipora · Pronósticos de fútbol gratis cada día', d: 'Pronósticos de fútbol gratis cada día, con todos los resultados a la vista, ganados y perdidos. Resultados en directo, estadísticas y aviso cuando salen los pronósticos.',
    h1: ['Pronósticos de fútbol.', 'Cada día.', 'Gratis.'], sub: 'Hasta 15 pronósticos al día, publicados antes del partido y nunca editados. Todos los resultados quedan a la vista: los aciertos y los fallos.',
    dl: 'Descargar para Android', play: 'Disponible en Google Play', ios: 'Versión para iPhone muy pronto', desk: 'Abre tiporaapp.com en tu móvil Android para instalarla.',
    today: 'Pronósticos de hoy', none: 'Todavía no hay pronósticos hoy: con las cuotas actuales, ningún partido tiene valor suficiente. Seguimos buscando hasta el inicio.', more: '+{n} más en la app', ko: 'Inicio', live: 'En juego',
    recH: 'Todos los resultados quedan a la vista', recS: 'Desde el {d}, a 10 unidades por pronóstico. Nada borrado, nada editado.', profit: 'Beneficio', hit: 'Acierto', tips: 'Pronósticos cerrados', days: 'Día a día',
    yest: 'Últimos resultados', won: 'Ganada', lost: 'Perdida', u: 'u',
    f: [['Resultados y estadísticas en directo', 'Sigue cada pronóstico en juego: marcador, incidencias, posesión, tiros y xG.'], ['Aviso cuando salen los pronósticos', 'Una notificación al día, en cuanto se publican. Desactívala cuando quieras.'], ['La Bola de nieve', 'Una apuesta al día con cuota de 2,00 o más. Cada acierto pasa a la siguiente. Cuatro seguidos la cierran.']],
    tg: '¿Prefieres Telegram? Pronósticos por la mañana, resultados por la noche.', foot: 'Tipora publica pronósticos de fútbol con fines informativos y de entretenimiento. No acepta apuestas ni tiene enlaces a casas de apuestas. Los pronósticos no son garantías. Solo +18: juega solo lo que puedas permitirte perder.', help: 'Ayuda: jugarbien.es', priv: 'Privacidad', sup: 'Soporte', lang: 'Idioma',
    m: { 1: 'Gana {h}', 2: 'Gana {a}', X: 'Empate', '1X': '{h} o empate', X2: '{a} o empate', 12: '{h} o {a}', O15: 'Más de 1,5 goles', U15: 'Menos de 1,5 goles', O25: 'Más de 2,5 goles', U25: 'Menos de 2,5 goles', O35: 'Más de 3,5 goles', U35: 'Menos de 3,5 goles', BTTSY: 'Ambos marcan', BTTSN: 'No marcan ambos' } },
  it: { t: 'Tipora · Pronostici di calcio gratis ogni giorno', d: 'Pronostici di calcio gratis ogni giorno, con ogni risultato registrato, vinti e persi. Risultati live, statistiche e avviso quando escono i pronostici.',
    h1: ['Pronostici di calcio.', 'Ogni giorno.', 'Gratis.'], sub: 'Fino a 15 pronostici al giorno, pubblicati prima della partita e mai modificati. Ogni risultato resta registrato: vinti e persi.',
    dl: 'Scarica per Android', play: 'Disponibile su Google Play', ios: 'Versione iPhone in arrivo', desk: 'Apri tiporaapp.com sul tuo telefono Android per installarla.',
    today: 'Pronostici di oggi', none: 'Ancora nessun pronostico oggi: con le quote attuali nessuna partita ha valore sufficiente. Continuiamo a cercare fino al calcio d\'inizio.', more: '+{n} nell\'app', ko: 'Inizio', live: 'Live',
    recH: 'Ogni risultato resta registrato', recS: 'Dal {d}, 10 unità a pronostico. Niente cancellato, niente modificato.', profit: 'Profitto', hit: 'Vincenti', tips: 'Pronostici chiusi', days: 'Giorno per giorno',
    yest: 'Ultimi risultati', won: 'Vinta', lost: 'Persa', u: 'u',
    f: [['Risultati e statistiche live', 'Segui ogni pronostico in diretta: punteggio, eventi, possesso, tiri e xG.'], ['Avviso quando escono i pronostici', 'Una notifica al giorno, appena vengono pubblicati. La disattivi quando vuoi.'], ['La Palla di neve', 'Una scommessa al giorno a quota 2,00 o più. Ogni vincita passa alla successiva. Quattro di fila la chiudono.']],
    tg: 'Preferisci Telegram? Pronostici al mattino, risultati la sera.', foot: 'Tipora pubblica pronostici sul calcio a scopo informativo e di intrattenimento. Non accetta scommesse e non ha link a bookmaker. I pronostici non sono garanzie. Solo 18+: gioca solo quello che puoi permetterti di perdere.', help: 'Aiuto: Telefono Verde 800 558822', priv: 'Privacy', sup: 'Assistenza', lang: 'Lingua',
    m: { 1: 'Vince {h}', 2: 'Vince {a}', X: 'Pareggio', '1X': '{h} o pareggio', X2: '{a} o pareggio', 12: '{h} o {a}', O15: 'Over 1,5', U15: 'Under 1,5', O25: 'Over 2,5', U25: 'Under 2,5', O35: 'Over 3,5', U35: 'Under 3,5', BTTSY: 'Goal', BTTSN: 'No goal' } },
  de: { t: 'Tipora · Jeden Tag kostenlose Fußballtipps', d: 'Jeden Tag kostenlose Fußballtipps, jedes Ergebnis dokumentiert, Gewinne wie Verluste. Live-Ergebnisse, Statistiken und eine Nachricht, sobald die Tipps da sind.',
    h1: ['Fußballtipps.', 'Jeden Tag.', 'Kostenlos.'], sub: 'Bis zu 15 Tipps am Tag, vor dem Anstoß veröffentlicht und nie geändert. Jedes Ergebnis bleibt stehen: Gewinne und Verluste.',
    dl: 'Für Android herunterladen', play: 'Jetzt bei Google Play', ios: 'iPhone-Version folgt', desk: 'Öffne tiporaapp.com auf deinem Android-Handy, um die App zu installieren.',
    today: 'Tipps von heute', none: 'Heute noch keine Tipps: mit den aktuellen Quoten hat kein Spiel genug Value. Wir suchen bis zum Anstoß weiter.', more: '+{n} weitere in der App', ko: 'Anstoß', live: 'Live',
    recH: 'Jedes Ergebnis bleibt stehen', recS: 'Seit {d}, 10 Einheiten pro Tipp. Nichts gelöscht, nichts geändert.', profit: 'Gewinn', hit: 'Trefferquote', tips: 'Abgerechnete Tipps', days: 'Tag für Tag',
    yest: 'Letzte Ergebnisse', won: 'Gewonnen', lost: 'Verloren', u: 'E',
    f: [['Live-Ergebnisse und Statistik', 'Verfolge jeden Tipp live: Spielstand, Ereignisse, Ballbesitz, Schüsse und xG.'], ['Nachricht, sobald die Tipps da sind', 'Eine Benachrichtigung am Tag, sobald die Tipps veröffentlicht sind. Jederzeit abschaltbar.'], ['Der Schneeball', 'Eine Wette am Tag ab Quote 2,00. Jeder Gewinn geht in die nächste. Vier in Folge sichern ihn.']],
    tg: 'Lieber Telegram? Morgens die Tipps, abends die Ergebnisse.', foot: 'Tipora veröffentlicht Fußballtipps zur Information und Unterhaltung. Es werden keine Wetten angenommen und es gibt keine Links zu Buchmachern. Tipps sind keine Garantie. Nur ab 18: setze nur, was du verlieren kannst.', help: 'Hilfe: check-dein-spiel.de', priv: 'Datenschutz', sup: 'Support', lang: 'Sprache',
    m: { 1: 'Sieg {h}', 2: 'Sieg {a}', X: 'Unentschieden', '1X': '{h} oder Remis', X2: '{a} oder Remis', 12: '{h} oder {a}', O15: 'Über 1,5 Tore', U15: 'Unter 1,5 Tore', O25: 'Über 2,5 Tore', U25: 'Unter 2,5 Tore', O35: 'Über 3,5 Tore', U35: 'Unter 3,5 Tore', BTTSY: 'Beide treffen', BTTSN: 'Nicht beide treffen' } }
};
const TG = { en: 'tiporatipsapp', es: 'tiporaes', it: 'tiporait', de: 'tiporade', pt: 'tiporapt' };
const NAMES = { en: 'English', es: 'Español', it: 'Italiano', de: 'Deutsch', pt: 'Português' };
export const LANGS = Object.keys(L);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LOGO = (c) => '<svg viewBox="252 252 562 520" width="30" height="28" aria-hidden="true"><rect x="252" y="252" width="520" height="104" rx="52" fill="' + c + '"/><rect x="449.6" y="252" width="124.8" height="520" rx="62.4" fill="' + c + '"/><circle cx="758.48" cy="678.4" r="67.6" fill="#2D5BFF"/></svg>';

export function landing(lang, playUrl) {
  const T = L[lang] || L.en;
  const cta = playUrl
    ? '<a class="cta" href="' + esc(playUrl) + '">' + T.play + '</a>'
    : '<a class="cta" href="/app?lang=' + lang + '" data-dl>' + T.dl + '</a>';
  const feats = T.f.map((x) => '<div class="feat"><h3>' + x[0] + '</h3><p>' + x[1] + '</p></div>').join('');
  const tgs = LANGS.map((l) => '<a href="https://t.me/' + TG[l] + '"' + (l === lang ? ' class="on"' : '') + '>' + NAMES[l] + '</a>').join('');
  const langs = LANGS.map((l) => '<a href="/?lang=' + l + '"' + (l === lang ? ' aria-current="true"' : '') + '>' + l.toUpperCase() + '</a>').join('');
  const html = `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(T.t)}</title><meta name="description" content="${esc(T.d)}">
<link rel="canonical" href="https://tiporaapp.com/${lang === 'en' ? '' : '?lang=' + lang}">${LANGS.map((l) => '<link rel="alternate" hreflang="' + l + '" href="https://tiporaapp.com/' + (l === 'en' ? '' : '?lang=' + l) + '">').join('')}
<meta property="og:title" content="${esc(T.t)}"><meta property="og:description" content="${esc(T.d)}"><meta property="og:image" content="https://tiporaapp.com/downloads/store/feature.png"><meta property="og:url" content="https://tiporaapp.com/"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/downloads/store/icon.png"><meta name="theme-color" content="#13213C">
<link rel="preload" href="/tp-fonts/barlow-condensed-latin-800-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>
@font-face{font-family:BC;font-weight:800;font-display:swap;src:url(/tp-fonts/barlow-condensed-latin-800-normal.woff2) format('woff2')}
@font-face{font-family:BC;font-weight:700;font-display:swap;src:url(/tp-fonts/barlow-condensed-latin-700-normal.woff2) format('woff2')}
@font-face{font-family:B;font-weight:400;font-display:swap;src:url(/tp-fonts/barlow-latin-400-normal.woff2) format('woff2')}
@font-face{font-family:B;font-weight:600;font-display:swap;src:url(/tp-fonts/barlow-latin-600-normal.woff2) format('woff2')}
@font-face{font-family:B;font-weight:700;font-display:swap;src:url(/tp-fonts/barlow-latin-700-normal.woff2) format('woff2')}
:root{--ink:#13213C;--ink2:#0D1830;--cob:#2D5BFF;--cobl:#7B98FF;--win:#3DD68C;--loss:#FF6B70;--paper:#EEF2F8;--mute:#5B6676}
*{box-sizing:border-box;margin:0}html{-webkit-text-size-adjust:100%}
body{font:17px/1.55 B,system-ui,sans-serif;color:var(--ink);background:var(--paper)}
a{color:inherit}a:focus-visible,button:focus-visible{outline:3px solid var(--cobl);outline-offset:3px;border-radius:6px}
.wrap{max-width:1120px;margin:0 auto;padding:0 22px}
header{background:var(--ink);color:#fff}
.bar{display:flex;align-items:center;justify-content:space-between;padding:18px 0}
.brand{display:flex;align-items:center;gap:8px;font:700 24px BC;letter-spacing:.6px;text-decoration:none}
.langs{display:flex;gap:4px;font:600 13px B}.langs a{text-decoration:none;padding:5px 7px;border-radius:6px;opacity:.6}.langs a[aria-current]{opacity:1;background:rgba(255,255,255,.1)}
.hero{display:grid;grid-template-columns:1.1fr .9fr;gap:56px;align-items:center;padding:40px 0 84px}
h1{font:800 clamp(52px,8.4vw,104px)/.9 BC;letter-spacing:-1px}
h1 span{display:block}h1 span:last-child{color:var(--win)}
.sub{font-size:19px;opacity:.86;margin:24px 0 32px;max-width:30em}
.cta{display:inline-block;background:var(--cob);color:#fff;text-decoration:none;font:700 19px B;padding:17px 30px;border-radius:14px;transition:background .15s}
.cta:hover{background:#4B72FF}
.note{font-size:14px;opacity:.6;margin-top:14px}
.ticket{background:#fff;color:var(--ink);border-radius:22px;padding:22px 24px 10px;box-shadow:0 30px 70px rgba(0,0,0,.35);transform:rotate(1.2deg)}
.tkh{display:flex;justify-content:space-between;align-items:baseline;font:800 26px BC;padding-bottom:10px;border-bottom:2px solid #E3E8F0}
.tkh small{font:600 14px B;color:var(--mute)}
.tip{display:grid;grid-template-columns:1fr auto;gap:2px 14px;padding:13px 0;border-top:1px solid #EDF0F5}.tip:first-of-type{border-top:0}
.tip .g{font:700 16px/1.25 B;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tip .s{font-size:14px;color:var(--mute);grid-column:1}
.tip .o{font:800 28px/1 BC;grid-row:1/3;grid-column:2;align-self:center;text-align:right}
.tip .st{font:700 12px B;padding:2px 8px;border-radius:99px;margin-left:6px;vertical-align:2px}
.W{background:#DFF5E9;color:#138A50}.L{background:#FDE4E5;color:#C8333A}.LV{background:#E5484D;color:#fff}
.tkm{font:600 14px B;color:var(--cob);padding:12px 0 8px;border-top:1px solid #EDF0F5}
.empty{padding:18px 0 22px;color:var(--mute)}
section{padding:84px 0}
h2{font:800 clamp(38px,5vw,60px)/1 BC;letter-spacing:-.3px}
.lede{color:var(--mute);margin-top:12px;max-width:36em}
.nums{display:grid;grid-template-columns:repeat(3,1fr);gap:0;margin-top:44px;border-top:2px solid var(--ink)}
.num{padding:22px 0}.num b{display:block;font:800 clamp(44px,6vw,76px)/1 BC}.num span{font:600 15px B;color:var(--mute)}
.pos{color:#138A50}.neg{color:#C8333A}
.bars{display:flex;align-items:center;gap:6px;height:120px;margin-top:26px;position:relative}
.bars:before{content:'';position:absolute;left:0;right:0;top:50%;border-top:1px dashed #B9C3D3}
.bar1{flex:1;display:flex;flex-direction:column;height:100%;position:relative}
.bar1 i{position:absolute;left:0;right:0;border-radius:4px}
.bar1 em{position:absolute;bottom:-22px;left:0;right:0;text-align:center;font:600 11px B;color:var(--mute);font-style:normal}
.cap{font:600 14px B;color:var(--mute);margin-top:34px}
.res{background:#fff;border-radius:18px;padding:8px 22px;margin-top:34px}
.res .tip .o{font-size:24px}
.feats{display:grid;grid-template-columns:repeat(3,1fr);gap:40px;margin-top:40px}
.feat h3{font:700 21px/1.2 B;margin-bottom:8px}.feat p{color:var(--mute)}
.dark{background:var(--ink);color:#fff}.dark .lede{color:#B9C5DC}
.tgs{display:flex;flex-wrap:wrap;gap:10px;margin-top:26px}.tgs a{text-decoration:none;border:2px solid rgba(255,255,255,.25);padding:10px 16px;border-radius:12px;font-weight:600}.tgs a.on,.tgs a:hover{border-color:#fff}
.dark .cta{margin-top:36px}
footer{background:var(--ink2);color:#9AA7BF;font-size:14px;padding:40px 0}
footer p{max-width:52em}footer nav{display:flex;gap:18px;margin-top:16px;flex-wrap:wrap}
@media (max-width:820px){.hero{grid-template-columns:1fr;gap:40px;padding:20px 0 64px}.ticket{transform:none}.feats{grid-template-columns:1fr;gap:26px}section{padding:60px 0}.nums{grid-template-columns:1fr 1fr}.num:last-child{grid-column:1/3}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
</style></head><body>
<header><div class="wrap"><div class="bar"><a class="brand" href="/?lang=${lang}">${LOGO('#fff')}TIPORA</a><nav class="langs" aria-label="${T.lang}">${langs}</nav></div>
<div class="hero"><div><h1>${T.h1.map((x) => '<span>' + x + '</span>').join('')}</h1><p class="sub">${T.sub}</p>${cta}<p class="note" id="note">${playUrl ? '' : T.ios}</p></div>
<div class="ticket" id="ticket" aria-live="polite"><div class="tkh">${T.today}<small id="tkd"></small></div><div class="empty">…</div></div></div></div></header>
<main>
<section><div class="wrap"><h2>${T.recH}</h2><p class="lede" id="recs"></p>
<div class="nums"><div class="num"><b id="np">–</b><span>${T.profit}</span></div><div class="num"><b id="nh">–</b><span>${T.hit}</span></div><div class="num"><b id="nt">–</b><span>${T.tips}</span></div></div>
<p class="cap">${T.days}</p><div class="bars" id="bars"></div>
<div class="res" id="res" hidden></div></div></section>
<section style="padding-top:0"><div class="wrap"><div class="feats">${feats}</div></div></section>
<section class="dark"><div class="wrap"><h2>Telegram</h2><p class="lede">${T.tg}</p><div class="tgs">${tgs}</div>${cta}</div></section>
</main>
<footer><div class="wrap"><p>${T.foot} ${T.help}</p><nav><a href="/privacy">${T.priv}</a><a href="/support">${T.sup}</a><a href="/responsible-gambling">Responsible gambling</a><a href="/terms">Terms</a><span>© Sunset Jungle, Unipessoal, Lda · not a gambling operator, no gambling licence, no bets taken</span><span>18+</span></nav></div></footer>
<script>
var T=${JSON.stringify({ m: T.m, more: T.more, none: T.none, ko: T.ko, live: T.live, won: T.won, lost: T.lost, u: T.u, recS: T.recS, desk: T.desk, ios: T.ios, yest: T.yest })},LANG=${JSON.stringify(lang)},PLAY=${playUrl ? 'true' : 'false'};
function e(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function lx(d){return new Date(d).toLocaleDateString('sv-SE',{timeZone:'Europe/Lisbon'})}
function teams(g){var p=String(g).split(/ [–-] /);return{h:p[0]||g,a:p[1]||''}}
function mk(p){var t=teams(p.game),s=T.m[p.sel]||p.label||p.sel;return s.replace('{h}',t.h).replace('{a}',t.a)}
function od(o){return(+o).toFixed(2)}
function row(p,live){var st='';if(p.res==='W')st='<span class="st W">'+T.won+'</span>';else if(p.res==='L')st='<span class="st L">'+T.lost+'</span>';else if(live)st='<span class="st LV">'+T.live+'</span>';
 var sub=mk(p)+(p.score?' · '+e(p.score):(!p.res&&!live&&p.utc?' · '+T.ko+' '+new Date(p.utc).toLocaleTimeString(LANG,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}):''));
 return '<div class="tip"><div class="g">'+e(p.game)+st+'</div><div class="s">'+e(sub)+'</div><div class="o">'+od(p.odd)+'</div></div>'}
function sign(n){return(n>=0?'+':'−')+Math.abs(n).toFixed(1)}
function get(u){return fetch(u).then(function(r){return r.json()})}
var today=lx(Date.now());
document.getElementById('tkd').textContent=new Date().toLocaleDateString(LANG,{weekday:'long',day:'numeric',month:'long'});
Promise.all([get('/api/tips/day?d='+today).catch(function(){return null}),get('/api/tips/live?d='+today).catch(function(){return{}})]).then(function(r){
 var d=r[0],lv=(r[1]&&r[1].live)||{},el=document.getElementById('ticket'),h=el.firstElementChild.outerHTML,ps=(d&&d.picks)||[];
 if(!ps.length){el.innerHTML=h+'<div class="empty">'+T.none+'</div>';return}
 var sh=ps.slice(0,5);el.innerHTML=h+sh.map(function(p){return row(p,!!lv[p.id])}).join('')+(ps.length>5?'<div class="tkm">'+T.more.replace('{n}',ps.length-5)+'</div>':'<div style="height:8px"></div>')});
get('/api/tips/history').then(function(x){if(!x||!x.ok)return;
 var w=x.w,l=x.l,n=w+l;document.getElementById('np').textContent=sign(x.profit)+' '+T.u;document.getElementById('np').className=x.profit>=0?'pos':'neg';
 document.getElementById('nh').textContent=n?Math.round(100*w/n)+'%':'–';document.getElementById('nt').textContent=n;
 document.getElementById('recs').textContent=T.recS.replace('{d}',new Date(x.since+'T12:00:00Z').toLocaleDateString(LANG,{day:'numeric',month:'long'}));
 var ds=x.days.filter(function(d){return d.w+d.l>0}).slice(0,14).reverse(),mx=Math.max.apply(null,ds.map(function(d){return Math.abs(d.profit)}).concat([1]));
 document.getElementById('bars').innerHTML=ds.map(function(d){var hgt=Math.max(3,50*Math.abs(d.profit)/mx),pos=d.profit>=0;return '<div class="bar1" title="'+d.d+': '+sign(d.profit)+'"><i style="'+(pos?'bottom:50%':'top:50%')+';height:'+hgt+'%;background:'+(pos?'var(--win)':'var(--loss)')+'"></i><em>'+(+d.d.slice(8))+'</em></div>'}).join('');
 var last=x.days.filter(function(d){return d.d<today&&d.w+d.l>0})[0];if(last){var r=document.getElementById('res');r.hidden=false;
  r.innerHTML='<div class="tkh" style="padding-top:12px">'+T.yest+'<small>'+new Date(last.d+'T12:00:00Z').toLocaleDateString(LANG,{weekday:'long',day:'numeric',month:'long'})+' · <b class="'+(last.profit>=0?'pos':'neg')+'">'+sign(last.profit)+' '+T.u+'</b></small></div>'+last.picks.filter(function(p){return p.res==='W'||p.res==='L'}).map(function(p){return row(p,false)}).join('')}
}).catch(function(){});
if(!PLAY&&!/Android/i.test(navigator.userAgent)){document.getElementById('note').textContent=(/iPhone|iPad/i.test(navigator.userAgent)?T.ios:T.desk)}
</script></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300', 'Content-Language': lang } });
}
