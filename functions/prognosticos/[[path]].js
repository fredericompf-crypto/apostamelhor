// /prognosticos/ — lista dos próximos jogos com antevisão
// /prognosticos/<casa>-vs-<fora>-<dd-mm-aaaa>/ — página de prognóstico de um jogo (gerada no servidor, boa para o Google)
import { esc, slugOf, gamesOfDay, modelFor, matchInfo, lastGames, formOf, topScores, picksFor, mixMarket, oddsTable, LGNAME, LG_ORDER, hora, dataLonga, ddmmyyyy, odd, pct } from '../../lib/prog.js';
import { predict } from '../../lib/valuepicks.js';
import { BOOKS, bookUrl } from '../../lib/aff.js';

const SITE = 'https://apostamelhor.pt';
const CSS = `
*{box-sizing:border-box}body{margin:0;background:#F3F5F8;color:#14181F;font:16px/1.55 Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
a{color:inherit}h1,h2,h3,.sg{font-family:'Space Grotesk',Inter,sans-serif}
.top{background:#FFFFFF;border-bottom:1px solid #E3E6EB}.top .in{max-width:1080px;margin:0 auto;padding:10px 16px;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center}
.logo{display:flex;align-items:center;gap:8px;font-weight:800;font-size:19px;text-decoration:none;margin-right:auto}.logo i{display:inline-flex;width:28px;height:28px;border-radius:8px;background:#14181F;color:#C6F432;align-items:center;justify-content:center;font-style:normal;font-size:14px}
.top nav{display:flex;flex-wrap:wrap;gap:4px}.top nav a{text-decoration:none;font-size:14px;font-weight:600;padding:8px 10px;border-radius:999px;color:#3B4452}.top nav a:hover{background:#F3F5F8}
.wrap{max-width:1080px;margin:0 auto;padding:18px 16px 40px}
.crumbs{font-size:13px;color:#5B6676;margin-bottom:10px}.crumbs a{text-decoration:none;color:#2F7A00}
.hero{background:#14181F;color:#FFFFFF;border-radius:20px;padding:22px;margin-bottom:16px}
.hero h1{margin:0 0 6px;font-size:clamp(24px,5vw,34px);line-height:1.15;letter-spacing:-.5px}
.meta{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px;color:#AEB6C2}
.vs{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;margin:18px 0 6px}
.team{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;font-weight:700}.team img{width:56px;height:56px;object-fit:contain;background:#FFFFFF;border-radius:12px;padding:6px}
.kick{font-family:'Space Grotesk',sans-serif;font-size:28px;font-weight:700;color:#C6F432;text-align:center}.kick small{display:block;font-size:12px;color:#AEB6C2;font-weight:500}
.prob{display:flex;height:10px;border-radius:5px;overflow:hidden;margin-top:14px}.prob span{display:block}
.probl{display:flex;justify-content:space-between;font-size:12px;color:#AEB6C2;margin-top:6px}
.card{background:#FFFFFF;border:1px solid #E3E6EB;border-radius:16px;padding:18px;margin-bottom:16px}
.card h2{margin:0 0 4px;font-size:22px}.sub{margin:0 0 12px;font-size:14px;color:#5B6676}
.picks{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px}
.pick{border:1px solid #E3E6EB;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:8px}.pick.main{border:2px solid #9BD12A;background:#F7FBEA}
.badge{align-self:flex-start;font-size:11px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;border-radius:999px;padding:3px 9px;background:#14181F;color:#C6F432}
.pick h3{margin:0;font-size:19px}.pick .o{display:flex;gap:8px;align-items:baseline}.pick .o b{font-family:'Space Grotesk',sans-serif;font-size:26px}
.pick p{margin:0;font-size:14px;color:#3B4452}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 16px;border-radius:12px;background:#C6F432;color:#0E1116;font-weight:800;text-decoration:none;font-size:15px}
.btn.dark{background:#14181F;color:#FFFFFF}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{padding:9px 8px;border-top:1px solid #EEF0F3;text-align:left}th{font-size:12px;color:#5B6676;font-weight:600;border-top:0}
td.n,th.n{text-align:right;white-space:nowrap}.val{color:#2F7A00;font-weight:700}.neg{color:#8A94A3}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px}
.chips{display:flex;gap:4px}.chip{display:inline-flex;width:24px;height:24px;border-radius:6px;align-items:center;justify-content:center;font-size:12px;font-weight:800;color:#FFFFFF}
.V{background:#2F9E44}.E{background:#8A94A3}.D{background:#D6455D}
.stat{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;padding:7px 0;border-top:1px solid #EEF0F3;font-size:14px}.stat span:nth-child(2){color:#5B6676;font-size:12px;text-align:center}.stat b:last-child{text-align:right}
.books{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.book{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;align-items:center;border:1px solid #E3E6EB;border-radius:14px;padding:14px;text-decoration:none;transition:border-color .15s,box-shadow .15s}
.book:hover{border-color:#9BD12A;box-shadow:0 4px 14px rgba(20,24,31,.06)}
.bl{width:46px;height:46px;border-radius:12px;display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-weight:800;font-size:15px;grid-row:span 2}
.book b{font-size:15px}.book .bt{font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:17px;line-height:1.25}
.book .tm{grid-column:1/-1;font-size:12px;color:#5B6676}.book .go{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:700;color:#2F7A00}
.book .go span:last-child{background:#C6F432;color:#0E1116;border-radius:10px;padding:8px 12px}
.book .od{font-size:12px;color:#5B6676;font-weight:600}
.faq details{border-top:1px solid #EEF0F3;padding:10px 0}.faq summary{cursor:pointer;font-weight:700}.faq p{margin:8px 0 0;color:#3B4452;font-size:15px}
.rg{font-size:12px;color:#5B6676;text-align:center;margin-top:20px;line-height:1.6}
.list a{display:grid;grid-template-columns:52px 1fr auto;gap:10px;align-items:center;padding:10px 4px;border-top:1px solid #EEF0F3;text-decoration:none}.list a:hover{background:#F7FBEA}
.list .t{font-family:'Space Grotesk',sans-serif;font-weight:700}.list .o{font-size:13px;color:#5B6676;white-space:nowrap}
`;

const page = ({ title, desc, canon, body, ld }) => `<!DOCTYPE html><html lang="pt-PT"><head><script>try{var t=localStorage.getItem("am_theme");if(t==="dark"||(t==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("am-dark")}catch(e){}</script><style>html.am-dark{filter:invert(1) hue-rotate(180deg);background:#fff}html.am-dark img,html.am-dark iframe,html.am-dark .am-noinv{filter:invert(1) hue-rotate(180deg)}</style><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(canon)}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(canon)}"><meta property="og:site_name" content="apostamelhor.pt">
<meta name="theme-color" content="#14181F"><link rel="icon" href="/icons/icon-192.png"><link rel="manifest" href="/manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
<style>${CSS}</style>${(ld || []).map((x) => '<script type="application/ld+json">' + JSON.stringify(x).replace(/</g, '\\u003c') + '</script>').join('')}</head><body>
<header class="top"><div class="in"><a class="logo" href="/"><i>▮</i>apostamelhor</a><nav><a href="/">⚽ Jogos</a><a href="/prognosticos/">🔍 Análises</a><a href="/apostas-do-dia">🎯 Apostas do dia</a><a href="/bonus">🎁 Bónus</a><a href="/casas">🏦 Casas de apostas</a><a href="/escola">🎓 Escola</a></nav></div></header>
<main class="wrap">${body}
<p class="rg">18+ · Joga com responsabilidade. Se o jogo deixou de ser diversão, liga para a Linha 1414 (gratuita e confidencial) ou pede a autoexclusão no SRIJ.<br>Só mostramos operadores licenciados pelo SRIJ. Os prognósticos são estimativas estatísticas, não garantias. Odds sujeitas a alteração.</p></main><script src="/consent.js" defer></script></body></html>`;

const html = (s, ttl, status) => new Response(s, { status: status || 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=' + (ttl || 900) } });
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const days = (n) => Array.from({ length: n }, (_, i) => iso(Date.now() + i * 864e5));
const lgName = (g) => LGNAME[g.lg] || 'Futebol';
const ini = (n) => n.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

function bookCards(g, slugGame) {
  const mw = (g.mk && g.mk['Match Winner']) || [];
  const o = (k) => { const z = mw.find((x) => x[0] === k); return z ? odd(z[1]) : null; };
  return BOOKS.map((b) => {
    const odds = b.name === 'Betano' && o('Home') ? `<span class="od">1 ${o('Home')} · X ${o('Draw')} · 2 ${o('Away')}</span>` : `<span class="od">Casa licenciada SRIJ</span>`;
    return `<a class="book" href="${esc(bookUrl(b))}" target="_blank" rel="sponsored nofollow noopener" data-book="${esc(b.name)}" data-game="${esc(slugGame)}"><span class="bl" style="background:${b.color}">${esc(ini(b.name))}</span><b>${esc(b.name)}</b>${odds}<span class="bt" style="grid-column:1/-1">${esc(b.bonus)}</span><span class="tm">${esc(b.terms)}</span><span class="go"><span>Apostar no ${esc(g.h)} – ${esc(g.a)}</span><span>Abrir ${esc(b.name)} →</span></span></a>`;
  }).join('');
}

async function gamePage(context, slug) {
  const m = /-(\d{2})-(\d{2})-(\d{4})$/.exec(slug);
  if (!m) return null;
  const d = m[3] + '-' + m[2] + '-' + m[1];
  const prev = iso(Date.parse(d) - 864e5);
  let g = null;
  for (const dd of [d, prev]) { const gs = await gamesOfDay(context.env, dd); g = gs.find((x) => slugOf(x) === slug); if (g) break; }
  if (!g) return null;
  const [mod, info] = await Promise.all([modelFor(context, g.lg, d), matchInfo(context, g.id)]);
  let P = mod.M ? predict(mod.M, g.h, g.a) : null;
  if (P && !(isFinite(P.p1) && isFinite(P.p2) && isFinite(P.lH) && isFinite(P.lA))) P = null;
  const I = info && info.ok ? info : null;
  const [lh, la] = I ? await Promise.all([lastGames(context, I.home.id), lastGames(context, I.away.id)]) : [[], []];
  const FH = formOf(lh.slice(0, 5)), FA = formOf(la.slice(0, 5));
  const picks = picksFor(g, P), table = oddsTable(g, P);
  const L = lgName(g), when = dataLonga(g.utc) + ' às ' + hora(g.utc), date = ddmmyyyy(g.utc).replace(/-/g, '/');
  const canon = SITE + '/prognosticos/' + slug + '/';
  const mw = (g.mk && g.mk['Match Winner']) || [], fair = (k) => { const z = mw.find((x) => x[0] === k); return z ? z[2] : null; };
  const PV = mixMarket(P, g); // a que mostramos; as sugestões continuam a usar P
  const pr = PV ? [PV.p1, PV.px, PV.p2] : [fair('Home'), fair('Draw'), fair('Away')];
  const fav = pr[0] != null ? (pr[0] >= pr[2] ? g.h : g.a) : null;
  const scores = P ? topScores(PV.lH, PV.lA) : [];
  const done = I && ['FT', 'AET', 'PEN'].indexOf(I.st) >= 0;

  // Texto: cada prognóstico explicado com números
  const why = (p) => {
    const parts = [];
    if (p.model != null) parts.push(`O nosso modelo dá ${pct(p.model)} a este mercado e o consenso das casas, sem margem, ${pct(p.fair)}.`);
    else parts.push(`As casas, sem margem, dão ${pct(p.fair)} a este mercado.`);
    parts.push(`A odd de ${odd(p.odd)} na Betano corresponde a ${pct(1 / p.odd)}` + (p.ev > 0.02 ? `, por isso há valor (+${Math.round(p.ev * 100)}%).` : ', um preço justo.'));
    if (p.grp === 'g' && FH && FA) parts.push(`Nos últimos 5 jogos, o ${g.h} teve ${pct(FH.o25)} de jogos com mais de 2,5 golos e o ${g.a} ${pct(FA.o25)}.`);
    if (p.grp === 'b' && FH && FA) parts.push(`Ambas marcaram em ${pct(FH.bt)} dos últimos jogos do ${g.h} e em ${pct(FA.bt)} dos do ${g.a}.`);
    if (p.grp === 'r' && FH && FA) parts.push(`Forma recente: ${g.h} ${FH.w}V ${FH.d}E ${FH.l}D, ${g.a} ${FA.w}V ${FA.d}E ${FA.l}D.`);
    return parts.join(' ');
  };
  const pickHtml = picks.length ? picks.map((p, i) => `<div class="pick${i === 0 ? ' main' : ''}"><span class="badge">${i === 0 ? 'Prognóstico principal' : 'Alternativa ' + i}</span><h3>${esc(p.label)}</h3><div class="o"><b>${odd(p.odd)}</b><span>na Betano · probabilidade ${pct(p.p)}</span></div><p>${esc(why(p))}</p><a class="btn" href="#onde-apostar">Ver onde apostar</a></div>`).join('')
    : '<p class="sub">Ainda não há odds suficientes para um prognóstico fiável. Volta mais perto do jogo.</p>';
  const tableHtml = table.map((t) => `<tr><th colspan="5" style="padding-top:14px;color:#14181F;font-size:13px">${esc(t.title)}</th></tr>` + t.r.map((r) => { const ok = r.model == null || Math.abs(r.model - r.fair) <= 0.15, ev = ok ? (r.model != null ? 0.5 * r.model + 0.5 * r.fair : r.fair) * r.odd - 1 : 0; return `<tr><td>${esc(r.lab)}</td><td class="n"><b>${odd(r.odd)}</b></td><td class="n">${odd(1 / r.fair)}</td><td class="n">${r.model != null ? pct(r.model) : '—'}</td><td class="n ${ev > 0.02 ? 'val' : 'neg'}">${ev > 0.02 ? '+' + Math.round(ev * 100) + '%' : '—'}</td></tr>`; }).join('')).join('');
  const formHtml = (name, F, gs) => !F ? '' : `<div><h3 style="margin:0 0 6px;font-size:17px"><a href="/equipa/${encodeURIComponent(name)}" style="text-decoration:none">${esc(name)} →</a></h3><div class="chips" aria-label="Forma">${F.seq.map((s) => `<span class="chip ${s}">${s}</span>`).join('')}</div>
<table style="margin-top:8px"><tbody>${gs.slice(0, 5).map((x) => `<tr><td style="color:#5B6676;white-space:nowrap">${x.d.slice(8, 10)}/${x.d.slice(5, 7)}</td><td><a href="/jogo/a${x.id}" style="text-decoration:none">${esc(x.h)} <b>${x.hg}–${x.ag}</b> ${esc(x.a)}</a></td></tr>`).join('')}</tbody></table></div>`;
  const statRow = (lab, a, b) => `<div class="stat"><b>${a}</b><span>${lab}</span><b>${b}</b></div>`;
  const cmp = FH && FA ? [statRow('Golos marcados por jogo', FH.gf.toFixed(1).replace('.', ','), FA.gf.toFixed(1).replace('.', ',')), statRow('Golos sofridos por jogo', FH.ga.toFixed(1).replace('.', ','), FA.ga.toFixed(1).replace('.', ',')), statRow('Jogos com +2,5 golos', pct(FH.o25), pct(FA.o25)), statRow('Ambas marcam', pct(FH.bt), pct(FA.bt)), statRow('Jogos sem sofrer', pct(FH.cs), pct(FA.cs))].join('') : '';
  const h2h = I && I.h2h && I.h2h.length ? I.h2h.slice(0, 5).map((x) => `<tr><td style="color:#5B6676;white-space:nowrap">${x.d.slice(8, 10)}/${x.d.slice(5, 7)}/${x.d.slice(0, 4)}</td><td>${x.id ? `<a href="/jogo/a${x.id}" style="text-decoration:none">` : ''}${esc(x.h)} <b>${x.sc[0]}–${x.sc[1]}</b> ${esc(x.a)}${x.id ? '</a>' : ''}</td><td style="color:#5B6676;font-size:12px">${esc(x.lg)}</td></tr>`).join('') : '';
  const main = picks[0];
  const intro = `${g.h} e ${g.a} defrontam-se ${dataLonga(g.utc)}, às ${hora(g.utc)}, para a ${L}${I && I.venue ? ', no ' + I.venue.split(',')[0] : ''}. ` +
    (fav && pr[0] != null ? `O ${fav} parte como favorito, com ${pct(Math.max(pr[0], pr[2]))} de probabilidade de vitória, contra ${pct(pr[1])} para o empate. ` : '') +
    (P ? `A nossa previsão, que junta as odds do mercado e os jogos da época, aponta para ${PV.lH.toFixed(1).replace('.', ',')} golos esperados do ${g.h} e ${PV.lA.toFixed(1).replace('.', ',')} do ${g.a}` + (scores[0] ? `, com ${scores[0][0]}–${scores[0][1]} como resultado mais provável. ` : '. ') : '') +
    (main ? `O nosso prognóstico principal é ${/^(Mais|Menos|Ambas|Empate)/.test(main.label) ? main.label[0].toLowerCase() + main.label.slice(1) : main.label} a ${odd(main.odd)}.` : '');
  const faq = [
    [`Qual é o prognóstico para o ${g.h} vs ${g.a}?`, main ? `O nosso prognóstico principal é ${main.label} a ${odd(main.odd)} na Betano, com ${pct(main.p)} de probabilidade estimada.` + (picks[1] ? ` Como alternativa, ${picks[1].label} a ${odd(picks[1].odd)}.` : '') : 'Ainda não há odds suficientes para um prognóstico fiável.'],
    [`Quem é o favorito no ${g.h} vs ${g.a}?`, fav ? `O ${fav}, com ${pct(Math.max(pr[0], pr[2]))} de probabilidade de vitória, segundo ${P ? 'a nossa previsão' : 'as odds sem margem'}. O empate tem ${pct(pr[1])}.` : 'As odds ainda não estão disponíveis.'],
    [`A que horas é o ${g.h} vs ${g.a}?`, `O jogo é ${dataLonga(g.utc)}, às ${hora(g.utc)} (hora de Portugal continental), a contar para a ${L}.`],
    ['Onde apostar neste jogo de forma legal?', 'Em qualquer casa de apostas licenciada pelo SRIJ, como a Betano, a Bwin, a Betclic, a Solverde, a LeBull ou a Placard. Compara as odds e os bónus de boas-vindas antes de te registares.']
  ];
  const ld = [
    { '@context': 'https://schema.org', '@type': 'SportsEvent', name: g.h + ' vs ' + g.a, startDate: g.utc, sport: 'Futebol', eventStatus: 'https://schema.org/EventScheduled', location: I && I.venue ? { '@type': 'Place', name: I.venue } : undefined,
      homeTeam: { '@type': 'SportsTeam', name: g.h }, awayTeam: { '@type': 'SportsTeam', name: g.a }, superEvent: { '@type': 'SportsEvent', name: L }, url: canon },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'apostamelhor.pt', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: 'Prognósticos', item: SITE + '/prognosticos/' }, { '@type': 'ListItem', position: 3, name: g.h + ' vs ' + g.a, item: canon }] },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
  ];
  const logo = (side) => I && I[side] && I[side].logo ? `<img src="${esc(I[side].logo)}" alt="" loading="lazy" width="56" height="56">` : '';
  const body = `<div class="crumbs"><a href="/">Início</a> › <a href="/prognosticos/">Análises</a> › ${esc(L)}</div>
<section class="hero"><h1>Análise e prognóstico ${esc(g.h)} vs ${esc(g.a)} (${esc(date)})</h1>
<div class="meta"><span>🏆 ${esc(L)}${I && I.lg && I.lg.round ? ' · ' + esc(I.lg.round) : ''}</span><span>📅 ${esc(when)}</span>${I && I.venue ? `<span>🏟️ ${esc(I.venue)}</span>` : ''}${I && I.referee ? `<span>🧑‍⚖️ ${esc(I.referee)}</span>` : ''}</div>
<div class="vs"><a class="team" style="text-decoration:none" href="/equipa/${encodeURIComponent(g.h)}">${logo('home')}<span>${esc(g.h)}</span></a><div class="kick">${done ? esc(I.score[0] + '–' + I.score[1]) : esc(hora(g.utc))}<small>${done ? 'Resultado final' : esc(dataLonga(g.utc))}</small></div><a class="team" style="text-decoration:none" href="/equipa/${encodeURIComponent(g.a)}">${logo('away')}<span>${esc(g.a)}</span></a></div>
<div style="text-align:center;margin-top:4px"><a href="/jogo/a${g.id}-${esc(slug.replace(/-\d{2}-\d{2}-\d{4}$/, ''))}" style="color:#C6F432;font-size:13px;font-weight:700">Estatísticas e odds ao minuto no comparador →</a></div>
${pr[0] != null ? `<div class="prob" aria-hidden="true"><span style="width:${Math.round(pr[0] * 100)}%;background:#C6F432"></span><span style="width:${Math.round(pr[1] * 100)}%;background:#6E7988"></span><span style="width:${Math.round(pr[2] * 100)}%;background:#7FD4FF"></span></div><div class="probl"><span>${esc(g.h)} ${pct(pr[0])}</span><span>Empate ${pct(pr[1])}</span><span>${esc(g.a)} ${pct(pr[2])}</span></div>` : ''}
</section>
<section class="card"><h2>Antevisão</h2><p style="margin:0">${esc(intro)}</p></section>
<section class="card"><h2>Os nossos prognósticos para o ${esc(g.h)} vs ${esc(g.a)}</h2><p class="sub">Probabilidade a meio caminho entre o nosso modelo e o consenso das casas. Só sugerimos mercados com probabilidade e preço razoáveis.</p><div class="picks">${pickHtml}</div></section>
${scores.length ? `<section class="card"><h2>Resultado mais provável</h2><p class="sub">Golos esperados: ${esc(g.h)} ${PV.lH.toFixed(2).replace('.', ',')} · ${esc(g.a)} ${PV.lA.toFixed(2).replace('.', ',')}</p><div class="picks">${scores.map((s, i) => `<div class="pick${i === 0 ? ' main' : ''}" style="align-items:center;text-align:center"><b class="sg" style="font-size:30px">${s[0]}–${s[1]}</b><span style="font-size:13px;color:#5B6676">${pct(s[2])} de probabilidade</span></div>`).join('')}</div></section>` : ''}
<section class="card"><h2>Odds para o ${esc(g.h)} vs ${esc(g.a)}</h2><p class="sub">Odd da Betano, odd justa (consenso de várias casas, sem margem) e valor esperado. Valor positivo quer dizer que a odd paga mais do que a probabilidade real.</p>
<div style="overflow-x:auto"><table><thead><tr><th>Mercado</th><th class="n">Betano</th><th class="n">Odd justa</th><th class="n">Modelo</th><th class="n">Valor</th></tr></thead><tbody>${tableHtml}</tbody></table></div></section>
${FH || FA ? `<section class="card"><h2>Forma recente</h2><p class="sub">Últimos 5 jogos em todas as competições</p><div class="grid2">${formHtml(g.h, FH, lh)}${formHtml(g.a, FA, la)}</div>
${cmp ? `<h3 style="margin:18px 0 4px;font-size:17px">Comparação</h3><div class="stat" style="border-top:0"><b>${esc(g.h)}</b><span></span><b>${esc(g.a)}</b></div>${cmp}` : ''}</section>` : ''}
${h2h ? `<section class="card"><h2>Confrontos diretos</h2><div style="overflow-x:auto"><table><tbody>${h2h}</tbody></table></div></section>` : ''}
<section class="card" id="onde-apostar"><h2>Onde apostar no ${esc(g.h)} vs ${esc(g.a)}</h2><p class="sub">Casas licenciadas pelo SRIJ, com o bónus de boas-vindas de cada uma. Compara antes de te registares: mais 0,10 na odd faz diferença ao fim de um mês.</p><div class="books">${bookCards(g, slug)}</div>
<p class="sub" style="margin:12px 0 0">Vê todos os bónus e condições na página <a href="/bonus" style="color:#2F7A00;font-weight:700">Bónus</a> ou compara as odds de todos os jogos no <a href="/" style="color:#2F7A00;font-weight:700">comparador</a>.</p></section>
<section class="card faq"><h2>Perguntas frequentes</h2>${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`;
  const title = `Prognóstico ${g.h} vs ${g.a} (${date}): odds e apostas`;
  const desc = `Prognóstico ${g.h} vs ${g.a} da ${L}${main ? ': ' + main.label + ' a ' + odd(main.odd) : ''}. Odds, probabilidades, forma recente, confrontos diretos e onde apostar legalmente.`;
  return html(page({ title, desc, canon, body, ld }), done ? 21600 : 900);
}

async function indexPage(context) {
  const all = [];
  for (const d of days(4)) { const gs = await gamesOfDay(context.env, d); gs.forEach((g) => { if (Date.parse(g.utc) > Date.now() - 2 * 3600e3) all.push(g); }); }
  const seen = {}; const games = all.filter((g) => (seen[g.id] ? false : (seen[g.id] = 1)));
  games.sort((a, b) => (a.utc < b.utc ? -1 : a.utc > b.utc ? 1 : LG_ORDER.indexOf(a.lg) - LG_ORDER.indexOf(b.lg)));
  const byDay = {}; games.forEach((g) => { const k = dataLonga(g.utc); (byDay[k] = byDay[k] || []).push(g); });
  const mw = (g, k) => { const z = ((g.mk && g.mk['Match Winner']) || []).find((x) => x[0] === k); return z ? odd(z[1]) : '—'; };
  const body = `<div class="crumbs"><a href="/">Início</a> › Análises</div>
<section class="hero"><h1>Análises e prognósticos de futebol para hoje e próximos dias</h1><div class="meta"><span>${games.length} jogos com antevisão, odds e prognóstico</span><span>Atualizado a cada 15 minutos</span></div></section>
${Object.keys(byDay).map((k) => `<section class="card list"><h2 style="text-transform:capitalize">${esc(k)}</h2>${byDay[k].map((g) => `<a href="/prognosticos/${esc(slugOf(g))}/"><span class="sg" style="color:#5B6676">${esc(hora(g.utc))}</span><span><span class="t">${esc(g.h)} vs ${esc(g.a)}</span><br><span style="font-size:12px;color:#5B6676">${esc(lgName(g))}</span></span><span class="o">1 ${mw(g, 'Home')} · X ${mw(g, 'Draw')} · 2 ${mw(g, 'Away')}</span></a>`).join('')}</section>`).join('') || '<section class="card"><p>Sem jogos com odds nos próximos dias. Volta mais tarde.</p></section>'}`;
  return html(page({ title: 'Prognósticos de futebol hoje: odds e apostas | apostamelhor.pt', desc: 'Prognósticos para os jogos de hoje e dos próximos dias: Liga Portugal, Liga dos Campeões, Premier League e mais. Odds, probabilidades e onde apostar legalmente.', canon: SITE + '/prognosticos/', body }), 900);
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const parts = (context.params.path || []).filter(Boolean);
  const cache = caches.default, key = new Request(url.origin + url.pathname.replace(/\/?$/, '/') + '?v=3');
  if (parts.length && !url.pathname.endsWith('/')) return Response.redirect(url.origin + url.pathname + '/', 301);
  // /prognosticos/?id=123 (links do comparador): redireciona para o endereço canónico do jogo
  const qid = +url.searchParams.get('id');
  if (!parts.length && qid) {
    for (let i = -1; i < 5; i++) { const gs = await gamesOfDay(context.env, iso(Date.now() + i * 864e5)); const g = gs.find((x) => x.id === qid); if (g) return Response.redirect(url.origin + '/prognosticos/' + slugOf(g) + '/', 302); }
    return Response.redirect(url.origin + '/prognosticos/', 302);
  }
  const hit = await cache.match(key);
  if (hit) return hit;
  let res;
  try {
    res = parts.length ? await gamePage(context, parts[0].toLowerCase()) : await indexPage(context);
  } catch (e) {
    res = html(page({ title: 'Prognóstico indisponível | apostamelhor.pt', desc: '', canon: SITE + '/prognosticos/', body: '<section class="card"><h2>Não foi possível carregar este prognóstico</h2><p>Tenta outra vez dentro de momentos ou vê <a href="/prognosticos/">todas as análises</a>.</p></section>' }), 60, 503);
    return res;
  }
  if (!res) res = html(page({ title: 'Jogo não encontrado | apostamelhor.pt', desc: '', canon: SITE + '/prognosticos/', body: '<section class="card"><h2>Não encontrámos este jogo</h2><p>Pode já ter passado ou ainda não ter odds. Vê <a href="/prognosticos/">todas as análises</a>.</p></section>' }), 300, 404);
  else context.waitUntil(cache.put(key, res.clone()));
  return res;
}
