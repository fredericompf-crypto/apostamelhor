// Mensagens do canal de Telegram do apostamelhor.pt (português, com ligações para o site, 18+ e Linha SRIJ)
const SITE = 'https://apostamelhor.pt';
const SEL = { '1': 'Vitória da casa', X: 'Empate', '2': 'Vitória de fora', '1X': 'Casa ou empate', X2: 'Fora ou empate', '12': 'Sem empate', O15: 'Mais de 1,5 golos', U15: 'Menos de 1,5 golos', O25: 'Mais de 2,5 golos', U25: 'Menos de 2,5 golos', O35: 'Mais de 3,5 golos', U35: 'Menos de 3,5 golos', BTTSY: 'Ambas marcam: sim', BTTSN: 'Ambas marcam: não' };
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const num = (v, d) => Number(v).toLocaleString('pt-PT', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d });
const signed = (v) => (v >= 0 ? '+' : '−') + num(Math.abs(v));
const dayTxt = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const hm = (utc) => new Date(utc).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Lisbon' });
const RESP = '\n\n<i>18+ · Sugestões estatísticas, não garantias. Joga com responsabilidade · Linha 1414</i>';
const sel = (p) => (p.label && !/^x$/i.test(p.label) ? p.label : SEL[p.sel] || p.sel);
const sum = (picks) => { let w = 0, l = 0, st = 0, ret = 0; (picks || []).forEach((p) => { if (p.res === 'W') { w++; st += 10; ret += 10 * p.odd; } else if (p.res === 'L') { l++; st += 10; } }); return { w, l, st, profit: Math.round((ret - st) * 100) / 100 }; };

export function amTips(d, picks) {
  const ord = picks.slice().sort((a, b) => Date.parse(a.utc) - Date.parse(b.utc));
  return '⚽ <b>Apostas do dia</b> · ' + dayTxt(d) + '\n\n' + ord.map((p) => '🕒 ' + hm(p.utc) + ' · <i>' + esc(p.lg) + '</i>\n<b>' + esc(p.game) + '</b>\n➡️ ' + esc(sel(p)) + ' @ <b>' + num(p.odd) + '</b>' + (p.p ? ' · ' + Math.round(p.p * 100) + '%' : '')).join('\n\n') +
    '\n\n📊 Odds de todas as casas, análises e histórico completo:\n👉 ' + SITE + '/apostas-do-dia' + RESP;
}
export function amResults(d, picks) {
  const ord = picks.slice().sort((a, b) => Date.parse(a.utc) - Date.parse(b.utc)), s = sum(picks);
  return '📊 <b>Resultados</b> · ' + dayTxt(d) + '\n\n' + ord.map((p) => (p.res === 'W' ? '✅' : p.res === 'L' ? '❌' : '➖') + ' ' + esc(p.game) + (p.score ? ' <b>' + esc(p.score) + '</b>' : '') + '\n     ' + esc(sel(p)) + ' @ ' + num(p.odd)).join('\n') +
    '\n\n<b>' + s.w + ' ganhas · ' + s.l + ' perdidas</b>\nSaldo do dia: <b>' + signed(s.profit) + ' u</b> (10 u por aposta)\n\n👉 Histórico completo: ' + SITE + '/apostas-do-dia' + RESP;
}
export function amMonth(ym, days) {
  let w = 0, l = 0, st = 0, pr = 0;
  days.forEach((dd) => { const s = sum(dd.picks); w += s.w; l += s.l; st += s.st; pr += s.profit; });
  pr = Math.round(pr * 100) / 100;
  const m = new Date(ym + '-15T12:00:00Z').toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' });
  return '🗓 <b>' + m.charAt(0).toUpperCase() + m.slice(1) + ': mês fechado</b>\n\n' + (pr >= 0 ? '🟢' : '🔴') + ' Lucro: <b>' + signed(pr) + ' u</b>\n' + (st ? 'ROI: <b>' + (pr >= 0 ? '+' : '−') + num(Math.abs(pr / st * 100), 1) + '%</b>\n' : '') +
    'Balanço: ' + w + ' ganhas · ' + l + ' perdidas\n<i>10 unidades por aposta, todas contadas</i>\n\n👉 ' + SITE + '/apostas-do-dia' + RESP;
}
export function amSnow(s) {
  const cur = s.pick; if (!cur) return null;
  return '❄️ <b>Bola de neve</b> · degrau ' + cur.step + ' de 4\n\n<b>' + esc(cur.game) + '</b> · ' + hm(cur.utc) + '\n➡️ ' + esc(sel(cur)) + ' @ <b>' + num(cur.odd) + '</b>\nEm jogo: <b>' + num(cur.stake) + ' u</b> → se ganhar, ' + num(cur.stake * cur.odd) + ' u para o próximo degrau\n\n' +
    'Uma aposta por dia, odd mínima 2,00, tudo o que se ganha vai para a seguinte. Quatro seguidas fecham a bola.\n👉 ' + SITE + '/apostas-do-dia' + RESP;
}
// Dicas da Escola: uma por dia, à vez
export const ESCOLA = [
  ['O que é uma odd', 'A odd diz quanto recebes por cada euro apostado. Odd 2,50 com 10 € dá 25 € (15 € de lucro). E diz também a probabilidade que a casa dá: 1 ÷ 2,50 = 40%.'],
  ['Simples, múltipla e sistema', 'Na simples basta acertar um jogo. Na múltipla as odds multiplicam-se, mas tens de acertar em todos: 3 jogos a 60% cada dão só 22% de hipótese de acertar tudo.'],
  ['Mais/Menos golos', 'Mais de 2,5 golos ganha com 3 ou mais golos no jogo. Menos de 2,5 ganha com 0, 1 ou 2. O meio golo existe para não haver empate na aposta.'],
  ['Ambas marcam', 'Ganha se as duas equipas marcarem pelo menos um golo, seja qual for o resultado. Um 1–1 ganha, um 3–0 perde.'],
  ['Handicap asiático', 'Dá vantagem ou desvantagem a uma equipa. Com −0,5 a equipa tem de ganhar. Com −1,0, se ganhar por um golo exatamente, devolvem-te a aposta.'],
  ['Cash out', 'Fechas a aposta antes do fim, por um valor que a casa propõe. Em média esse valor é um pouco pior do que o justo: só compensa quando mudaste de ideias por uma razão a sério.'],
  ['Apostas ao vivo', 'As odds mudam a cada minuto. Ajuda ver o jogo e conhecer as estatísticas (remates, golos esperados). Cuidado com o impulso: decide o limite antes de começar.'],
  ['Comparar odds', 'A mesma aposta pode pagar 1,85 numa casa e 2,00 noutra. Ao fim de 100 apostas, essa diferença vale mais do que muito palpite. É para isso que serve o apostamelhor.'],
  ['Gestão de banca', 'Define um valor só para apostar (a banca) e aposta sempre uma pequena parte, 1% a 3%. Assim uma má semana não te tira do jogo.'],
  ['Value betting', 'Há valor quando a probabilidade real é maior do que a que a odd mostra. Odd 2,50 (40%) num jogo que vale 45% é uma aposta com valor, mesmo que perca hoje.'],
  ['Critério de Kelly', 'Uma fórmula para decidir quanto apostar consoante o valor da aposta. Na prática usa-se meio Kelly ou menos, porque as nossas probabilidades nunca são exatas.'],
  ['Martingale: porque falha', 'Dobrar depois de cada derrota parece seguro, mas 7 derrotas seguidas a partir de 10 € pedem 1.280 € numa só aposta. As sequências más acontecem mais do que se pensa.'],
  ['Margem da casa', 'Soma as probabilidades das odds de um jogo: dá mais de 100%. Esse excesso é a margem da casa. Quanto mais baixa, melhor para ti.'],
  ['Variância', 'Mesmo com valor, perdes muitas vezes. Uma aposta a 2,00 com 55% de hipótese perde 45 em cada 100. Julga os resultados ao fim de centenas de apostas, não de uma semana.'],
  ['Roleta europeia vs. americana', 'A europeia tem um zero (vantagem da casa 2,7%); a americana tem dois (5,3%). Se jogares roleta, escolhe sempre a europeia.'],
  ['Slots: RTP e volatilidade', 'O RTP diz quanto a slot devolve a longo prazo (ex.: 96%). A volatilidade diz se paga pouco e muitas vezes ou muito e raramente.'],
  ['Blackjack', 'Com a estratégia básica, a vantagem da casa desce para perto de 0,5%. Sem ela, é muito maior. Nunca faças o seguro.'],
  ['Poker: pot odds', 'Se tens de pagar 10 para ganhar um pote de 40, precisas de ganhar mais de 20% das vezes para valer a pena. Conta os outs antes de pagar.'],
  ['Bónus de boas-vindas', 'Lê sempre os requisitos: quantas vezes tens de apostar o bónus, a odd mínima e o prazo. Um bónus menor com regras simples vale muitas vezes mais.'],
  ['Definir limites', 'Nas casas licenciadas pelo SRIJ podes definir limites de depósito e de tempo. Faz isso no primeiro dia, com a cabeça fria.'],
  ['Sinais de alerta', 'Apostar para recuperar perdas, esconder o que se aposta ou pedir dinheiro para jogar são sinais de alerta. A Linha 1414 ajuda, de forma gratuita.'],
  ['Autoexclusão', 'Em Portugal podes pedir a autoexclusão de todas as casas licenciadas, no site do SRIJ. É gratuita e é uma boa ferramenta quando o jogo deixa de ser diversão.']
];
export function amEscola(n) {
  const [t, txt] = ESCOLA[n % ESCOLA.length];
  return '📚 <b>Escola apostamelhor · ' + esc(t) + '</b>\n\n' + esc(txt) + '\n\n👉 Lição completa e mais dicas: ' + SITE + '/escola' + RESP;
}
