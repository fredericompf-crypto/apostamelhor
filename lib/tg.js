// Telegram: canais da Tipora (um por língua). O bot descobre sozinho os canais onde foi posto como administrador
// e escolhe a língua pelo nome do canal (EN/ES/IT/DE/PT, English, Español, Italiano, Deutsch, Português...).
// Segredo no Cloudflare: TELEGRAM_BOT_TOKEN. Opcional: TELEGRAM_CHANNELS = {"en":"@canal",...} para fixar à mão.
import { kvGet, kvPut } from './cf-shared.js';

export const LANGS = ['en', 'es', 'it', 'de', 'pt'];
const TZ = { en: 'Europe/London', es: 'Europe/Madrid', it: 'Europe/Rome', de: 'Europe/Berlin', pt: 'Europe/Lisbon' };
const LOC = { en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE', pt: 'pt-PT' };
const APP = 'https://tiporaapp.com/app';
const DL = (l) => APP + '?direct=1&lang=' + l; // download direto do APK mais recente
const BTN = {
  en: ['📤 Share with a friend', '📲 Download the free app', 'Free football tips every day, with the full record of wins and losses 👇'],
  es: ['📤 Compartir', '📲 Descargar la app gratis', 'Pronósticos de fútbol gratis cada día, con el historial completo de aciertos y fallos 👇'],
  it: ['📤 Condividi', '📲 Scarica l\'app gratis', 'Pronostici di calcio gratis ogni giorno, con lo storico completo di vinte e perse 👇'],
  de: ['📤 Teilen', '📲 Gratis-App laden', 'Jeden Tag kostenlose Fußballtipps, mit der kompletten Bilanz aller Treffer und Fehler 👇'],
  pt: ['📤 Partilhar com um amigo', '📲 Descarregar a app grátis', 'Apostas de futebol grátis todos os dias, com o histórico completo de ganhos e perdas 👇'],
  am: ['📤 Partilhar com um amigo', '🌐 Ver no site', 'Apostas do dia grátis, resultados à noite e dicas para apostar melhor. Com o histórico todo à vista 👇']
};

const SEL = {
  en: { '1': 'Home win', X: 'Draw', '2': 'Away win', '1X': 'Home or draw', X2: 'Away or draw', '12': 'No draw', O15: 'Over 1.5 goals', U15: 'Under 1.5 goals', O25: 'Over 2.5 goals', U25: 'Under 2.5 goals', O35: 'Over 3.5 goals', U35: 'Under 3.5 goals', BTTSY: 'Both teams to score', BTTSN: 'Not both teams to score' },
  es: { '1': 'Gana el local', X: 'Empate', '2': 'Gana el visitante', '1X': 'Local o empate', X2: 'Visitante o empate', '12': 'Sin empate', O15: 'Más de 1,5 goles', U15: 'Menos de 1,5 goles', O25: 'Más de 2,5 goles', U25: 'Menos de 2,5 goles', O35: 'Más de 3,5 goles', U35: 'Menos de 3,5 goles', BTTSY: 'Ambos marcan', BTTSN: 'No marcan ambos' },
  it: { '1': 'Vittoria casa', X: 'Pareggio', '2': 'Vittoria trasferta', '1X': 'Casa o pareggio', X2: 'Trasferta o pareggio', '12': 'Niente pareggio', O15: 'Over 1,5', U15: 'Under 1,5', O25: 'Over 2,5', U25: 'Under 2,5', O35: 'Over 3,5', U35: 'Under 3,5', BTTSY: 'Goal (entrambe segnano)', BTTSN: 'No goal' },
  de: { '1': 'Heimsieg', X: 'Unentschieden', '2': 'Auswärtssieg', '1X': 'Heim oder Remis', X2: 'Auswärts oder Remis', '12': 'Kein Remis', O15: 'Über 1,5 Tore', U15: 'Unter 1,5 Tore', O25: 'Über 2,5 Tore', U25: 'Unter 2,5 Tore', O35: 'Über 3,5 Tore', U35: 'Unter 3,5 Tore', BTTSY: 'Beide treffen', BTTSN: 'Nicht beide treffen' },
  pt: { '1': 'Vitória da casa', X: 'Empate', '2': 'Vitória de fora', '1X': 'Casa ou empate', X2: 'Fora ou empate', '12': 'Sem empate', O15: 'Mais de 1,5 golos', U15: 'Menos de 1,5 golos', O25: 'Mais de 2,5 golos', U25: 'Menos de 2,5 golos', O35: 'Mais de 3,5 golos', U35: 'Menos de 3,5 golos', BTTSY: 'Ambas marcam', BTTSN: 'Não marcam ambas' }
};
const TX = {
  en: { tips: "⚽ <b>Today's tips</b> · {d}", res: '📊 <b>Results</b> · {d}', month: '🗓 <b>{m} — month closed</b>', won: 'won', lost: 'lost', voided: 'void', day: 'Day', profit: 'Profit', stake: '10 units per tip', roi: 'ROI', get: '📲 All tips, live scores and full record in the free app', resp: '18+ · Tips, not guarantees. Bet responsibly.', rec: 'Record' },
  es: { tips: '⚽ <b>Pronósticos de hoy</b> · {d}', res: '📊 <b>Resultados</b> · {d}', month: '🗓 <b>{m} — mes cerrado</b>', won: 'ganadas', lost: 'perdidas', voided: 'nula', day: 'Día', profit: 'Beneficio', stake: '10 unidades por pronóstico', roi: 'ROI', get: '📲 Todos los pronósticos, resultados en directo e historial en la app gratis', resp: '+18 · Pronósticos, no garantías. Juega con responsabilidad.', rec: 'Balance' },
  it: { tips: '⚽ <b>Pronostici di oggi</b> · {d}', res: '📊 <b>Risultati</b> · {d}', month: '🗓 <b>{m} — mese chiuso</b>', won: 'vinte', lost: 'perse', voided: 'nulla', day: 'Giorno', profit: 'Profitto', stake: '10 unità a pronostico', roi: 'ROI', get: "📲 Tutti i pronostici, risultati live e storico nell'app gratuita", resp: '18+ · Pronostici, non garanzie. Gioca responsabilmente.', rec: 'Bilancio' },
  de: { tips: '⚽ <b>Tipps von heute</b> · {d}', res: '📊 <b>Ergebnisse</b> · {d}', month: '🗓 <b>{m} — Monat abgeschlossen</b>', won: 'gewonnen', lost: 'verloren', voided: 'ungültig', day: 'Tag', profit: 'Gewinn', stake: '10 Einheiten pro Tipp', roi: 'Rendite', get: '📲 Alle Tipps, Live-Ergebnisse und die ganze Bilanz in der kostenlosen App', resp: '18+ · Tipps, keine Garantien. Spiele verantwortungsvoll.', rec: 'Bilanz' },
  pt: { tips: '⚽ <b>Apostas do dia</b> · {d}', res: '📊 <b>Resultados</b> · {d}', month: '🗓 <b>{m} — mês fechado</b>', won: 'ganhas', lost: 'perdidas', voided: 'anulada', day: 'Dia', profit: 'Lucro', stake: '10 unidades por aposta', roi: 'ROI', get: '📲 Todas as apostas, resultados ao vivo e histórico na app grátis', resp: '18+ · Sugestões, não garantias. Joga com responsabilidade.', rec: 'Balanço' }
};
const FR = [[1,10],[1,9],[1,8],[2,15],[1,7],[1,6],[2,11],[1,5],[2,9],[1,4],[2,7],[3,10],[1,3],[4,11],[2,5],[4,9],[1,2],[8,15],[4,7],[8,13],[4,6],[8,11],[4,5],[5,6],[10,11],[1,1],[21,20],[11,10],[6,5],[5,4],[11,8],[6,4],[13,8],[7,4],[15,8],[2,1],[85,40],[9,4],[5,2],[11,4],[3,1],[10,3],[7,2],[4,1],[9,2],[5,1],[11,2],[6,1],[13,2],[7,1],[15,2],[8,1],[9,1],[10,1],[12,1],[14,1],[16,1],[20,1],[25,1],[33,1],[50,1],[100,1]];
const frac = (o) => { const v = o - 1; let b = FR[0]; FR.forEach((x) => { if (Math.abs(x[0] / x[1] - v) < Math.abs(b[0] / b[1] - v)) b = x; }); return b[0] === 1 && b[1] === 1 ? 'Evs' : b[0] + '/' + b[1]; };
// No canal inglês a odd aparece também em fração (formato do Reino Unido)
const oddTxt = (l, o) => num(l, o) + (l === 'en' ? ' (' + frac(o) + ')' : '');
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const num = (l, v, d) => Number(v).toLocaleString(LOC[l], { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d });
const signed = (l, v) => (v >= 0 ? '+' : '−') + num(l, Math.abs(v));
const dayTxt = (l, d) => new Date(d + 'T12:00:00Z').toLocaleDateString(LOC[l], { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const hm = (l, utc) => new Date(utc).toLocaleTimeString(LOC[l], { hour: '2-digit', minute: '2-digit', timeZone: TZ[l] });
const footer = (l) => '\n\n📲 <a href="' + DL(l) + '">' + TX[l].get.replace(/^📲\s*/, '') + '</a>\n\n<i>' + TX[l].resp + '</i>';
export function sumPicks(picks) { let w = 0, l = 0, v = 0, st = 0, ret = 0; (picks || []).forEach((p) => { if (p.res === 'W') { w++; st += 10; ret += 10 * p.odd; } else if (p.res === 'L') { l++; st += 10; } else if (p.res === 'V') v++; }); return { w, l, v, st, profit: Math.round((ret - st) * 100) / 100 }; }

export function msgTips(l, d, picks) {
  const ord = picks.slice().sort((a, b) => Date.parse(a.utc) - Date.parse(b.utc));
  return TX[l].tips.replace('{d}', dayTxt(l, d)) + '\n\n' + ord.map((p) => '🕒 ' + hm(l, p.utc) + ' · <i>' + esc(p.lg) + '</i>\n<b>' + esc(p.game) + '</b>\n➡️ ' + esc(SEL[l][p.sel] || p.sel) + ' @ <b>' + oddTxt(l, p.odd) + '</b>').join('\n\n') + '\n\n<i>' + TX[l].stake + '</i>' + footer(l);
}
export function msgResults(l, d, picks) {
  const ord = picks.slice().sort((a, b) => Date.parse(a.utc) - Date.parse(b.utc)), s = sumPicks(picks);
  const ic = (p) => (p.res === 'W' ? '✅' : p.res === 'L' ? '❌' : '➖');
  return TX[l].res.replace('{d}', dayTxt(l, d)) + '\n\n' + ord.map((p) => ic(p) + ' ' + esc(p.game) + (p.score ? ' <b>' + esc(p.score) + '</b>' : '') + '\n     ' + esc(SEL[l][p.sel] || p.sel) + ' @ ' + oddTxt(l, p.odd)).join('\n') +
    '\n\n<b>' + s.w + ' ' + TX[l].won + ' · ' + s.l + ' ' + TX[l].lost + '</b>\n' + TX[l].day + ': <b>' + signed(l, s.profit) + 'u</b>' + footer(l);
}
export function msgMonth(l, ym, days) {
  let w = 0, lo = 0, st = 0, pr = 0, best = null;
  days.forEach((dd) => { const s = sumPicks(dd.picks); w += s.w; lo += s.l; st += s.st; pr += s.profit; if (!best || s.profit > best.p) best = { d: dd.d, p: s.profit }; });
  pr = Math.round(pr * 100) / 100;
  const m = new Date(ym + '-15T12:00:00Z').toLocaleDateString(LOC[l], { month: 'long', year: 'numeric' });
  return TX[l].month.replace('{m}', m.charAt(0).toUpperCase() + m.slice(1)) + '\n\n' + (pr >= 0 ? '🟢' : '🔴') + ' ' + TX[l].profit + ': <b>' + signed(l, pr) + 'u</b>\n' +
    (st ? TX[l].roi + ': <b>' + (pr >= 0 ? '+' : '−') + num(l, Math.abs(pr / st * 100), 1) + '%</b>\n' : '') + TX[l].rec + ': ' + w + ' ' + TX[l].won + ' · ' + lo + ' ' + TX[l].lost + '\n<i>' + TX[l].stake + '</i>' + footer(l);
}

async function tg(env, method, body) {
  const r = await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/' + method, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  return r.json();
}
export const langOf = (title) => {
  if (/aposta\s*melhor/i.test(String(title || ''))) return 'am'; // canal do apostamelhor.pt (conteúdo próprio)
  const t = ' ' + String(title || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase() + ' ';
  if (/[\s(\[|·-](es|esp|espanol|spanish)[\s)\]|·-]|pronostico|apuesta/.test(t)) return 'es';
  if (/[\s(\[|·-](it|ita|italiano|italian)[\s)\]|·-]|pronostici|scommess/.test(t)) return 'it';
  if (/[\s(\[|·-](de|deu|deutsch|german)[\s)\]|·-]|tipps|wetten/.test(t)) return 'de';
  if (/[\s(\[|·-](pt|por|portugues|portuguese)[\s)\]|·-]|aposta|palpite|prognostico/.test(t)) return 'pt';
  return 'en';
};
// Canais conhecidos: { chatId: { lang, title } }. Atualiza com os canais onde o bot entrou ou saiu.
export async function channels(env) {
  let ch = (await kvGet(env, 'tg_channels')) || {}, changed = false;
  if (env.TELEGRAM_CHANNELS) { try { const fx = JSON.parse(env.TELEGRAM_CHANNELS); ch = {}; for (const l in fx) ch[fx[l]] = { lang: l, title: fx[l] }; return ch; } catch (e) {} }
  try {
    const off = (await kvGet(env, 'tg_offset')) || 0;
    const u = await tg(env, 'getUpdates', { offset: off, timeout: 0, allowed_updates: ['my_chat_member'] });
    let last = off;
    (u.result || []).forEach((x) => {
      last = Math.max(last, x.update_id + 1);
      const m = x.my_chat_member; if (!m || !m.chat || m.chat.type !== 'channel') return;
      const id = String(m.chat.id), st = m.new_chat_member && m.new_chat_member.status;
      if (st === 'administrator') { ch[id] = { lang: langOf(m.chat.title), title: m.chat.title || '', user: m.chat.username || '' }; changed = true; }
      else if (ch[id]) { delete ch[id]; changed = true; }
    });
    if (last !== off) await kvPut(env, 'tg_offset', last);
    if (changed) await kvPut(env, 'tg_channels', ch);
  } catch (e) {}
  return ch;
}
export async function postAll(env, make, kind, silent) {
  if (!env.TELEGRAM_BOT_TOKEN) return 0;
  const ch = await channels(env); let n = 0;
  for (const id in ch) {
    if ((kind === 'am') !== (ch[id].lang === 'am')) continue; // Tipora e apostamelhor nunca se misturam
    try {
      // Botões por baixo de cada mensagem: partilhar o canal (é assim que os canais crescem) e abrir a app/o site
      let user = ch[id].user;
      if (user === undefined || user === null) { const g = await tg(env, 'getChat', { chat_id: id }); user = (g.ok && g.result.username) || ''; ch[id].user = user; await kvPut(env, 'tg_channels', ch); }
      const l = ch[id].lang, B = BTN[l] || BTN.en, kb = [];
      // Primeiro o download da app (Tipora) / o site (apostamelhor); depois partilhar o canal
      kb.push({ text: B[1], url: l === 'am' ? 'https://apostamelhor.pt/apostas-do-dia' : DL(l) });
      if (user) kb.push({ text: B[0], url: 'https://t.me/share/url?url=' + encodeURIComponent('https://t.me/' + user) + '&text=' + encodeURIComponent(B[2]) });
      const r = await tg(env, 'sendMessage', { chat_id: id, text: make(l), parse_mode: 'HTML', link_preview_options: { is_disabled: true }, ...(silent ? { disable_notification: true } : {}), reply_markup: { inline_keyboard: kb.map((x) => [x]) } });
      if (r.ok) n++;
    } catch (e) {}
  }
  return n;
}

// Mensagem de boas-vindas fixada no topo de cada canal (uma vez por canal): o que é e onde descarregar a app
const WEL = {
  en: "👋 <b>Welcome to Tipora</b>\n\nFree football tips every day:\n⚽ Tips every morning, posted before kick-off\n📊 Results every night, wins AND losses\n🗓 Monthly profit on the 1st\n\n📲 <b>Get the free app</b> for live scores, match stats and the full record:\n\n<i>18+ · Tips, not guarantees. Bet responsibly.</i>",
  es: "👋 <b>Bienvenido a Tipora</b>\n\nPronósticos de fútbol gratis cada día:\n⚽ Pronósticos cada mañana, antes del partido\n📊 Resultados cada noche, aciertos Y fallos\n🗓 Beneficio del mes el día 1\n\n📲 <b>Descarga la app gratis</b>: resultados en directo, estadísticas y el historial completo:\n\n<i>+18 · Pronósticos, no garantías. Juega con responsabilidad.</i>",
  it: "👋 <b>Benvenuto su Tipora</b>\n\nPronostici di calcio gratis ogni giorno:\n⚽ Pronostici ogni mattina, prima del fischio d'inizio\n📊 Risultati ogni sera, vinte E perse\n🗓 Profitto del mese il giorno 1\n\n📲 <b>Scarica l'app gratis</b>: risultati live, statistiche e lo storico completo:\n\n<i>18+ · Pronostici, non garanzie. Gioca responsabilmente.</i>",
  de: "👋 <b>Willkommen bei Tipora</b>\n\nJeden Tag kostenlose Fußballtipps:\n⚽ Tipps jeden Morgen, vor dem Anstoß\n📊 Ergebnisse jeden Abend, Treffer UND Fehler\n🗓 Monatsgewinn am 1.\n\n📲 <b>Lade die Gratis-App</b>: Live-Ergebnisse, Statistiken und die ganze Bilanz:\n\n<i>18+ · Tipps, keine Garantien. Spiele verantwortungsvoll.</i>",
  pt: "👋 <b>Bem-vindo à Tipora</b>\n\nApostas de futebol grátis todos os dias:\n⚽ Apostas todas as manhãs, antes do jogo\n📊 Resultados à noite, ganhas E perdidas\n🗓 Lucro do mês no dia 1\n\n📲 <b>Descarrega a app grátis</b>: resultados ao vivo, estatísticas e o histórico completo:\n\n<i>18+ · Sugestões, não garantias. Joga com responsabilidade.</i>"
};
export async function welcomeAll(env) {
  const ch = await channels(env), done = (await kvGet(env, 'tg_welcome2')) || {}; let n = 0;
  for (const id in ch) {
    const l = ch[id].lang; if (!WEL[l] || done[id]) continue;
    const r = await tg(env, 'sendMessage', { chat_id: id, text: WEL[l], parse_mode: 'HTML', link_preview_options: { is_disabled: true }, reply_markup: { inline_keyboard: [[{ text: (BTN[l] || BTN.en)[1], url: DL(l) }]] } });
    if (r.ok) { n++; done[id] = 1; try { await tg(env, 'pinChatMessage', { chat_id: id, message_id: r.result.message_id, disable_notification: true }); } catch (e) {} }
  }
  if (n) await kvPut(env, 'tg_welcome2', done);
  return n;
}

// Vídeo com legenda nos canais de uma língua (Tipora: 'en','es','it','de','pt'; apostamelhor: 'am')
export async function postVideo(env, lang, video, caption) {
  if (!env.TELEGRAM_BOT_TOKEN) return 0;
  const ch = await channels(env); let n = 0;
  for (const id in ch) {
    if (ch[id].lang !== lang) continue;
    try { const r = await tg(env, 'sendVideo', { chat_id: id, video, caption: String(caption).slice(0, 1024), supports_streaming: true }); if (r.ok) n++; } catch (e) {}
  }
  return n;
}
