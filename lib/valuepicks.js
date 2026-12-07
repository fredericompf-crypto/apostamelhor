// Apostas do dia pelo método de VALOR, calculadas no servidor (não precisam de ninguém abrir o site).
// Modelo: Poisson com ataque/defesa em casa e fora (jogos recentes pesam mais) + correção Dixon-Coles,
// com os resultados da época de cada liga (API-Football). Igual ao modelo das ligas novas no site.
// Regras: só odds reais da Betano entre 1,70 e 3,50; a probabilidade usada fica a meio caminho entre o modelo
// e a do mercado (sem margem); ignora diferenças de mais de 15 pontos para o mercado; entra só se o valor esperado for ≥ 5%. Uma por jogo, no máximo 12.
import { afGet } from './af.js';

export async function leagueResults(env, id, season) {
  const r = await afGet(env, '/fixtures?league=' + id + '&season=' + season + '&status=FT-AET-PEN', { noRetry: true });
  return (r.response || []).map((x) => { const ft = x.score && x.score.fulltime && x.score.fulltime.home != null ? x.score.fulltime : x.goals; return [x.fixture.date.slice(0, 10), x.teams.home.name, x.teams.away.name, ft.home, ft.away]; })
    .filter((z) => z[3] != null && z[4] != null).sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

export function buildModel(g) {
  if (!g || g.length < 20) return null;
  const now = Date.now(), T = {}; let sh = 0, sa = 0, sw = 0;
  const blank = () => ({ hf: 0, ha: 0, hn: 0, af: 0, aa: 0, an: 0, n: 0 });
  g.forEach(([d, h, a, hg, ag]) => {
    const w = Math.pow(0.5, (now - Date.parse(d)) / 864e5 / 150);
    sh += hg * w; sa += ag * w; sw += w;
    const th = (T[h] = T[h] || blank()), ta = (T[a] = T[a] || blank());
    th.hf += hg * w; th.ha += ag * w; th.hn += w; th.n++; ta.af += ag * w; ta.aa += hg * w; ta.an += w; ta.n++;
  });
  const hA = sh / sw, aA = sa / sw, mA = (hA + aA) / 2, k = 3, R = {};
  Object.keys(T).forEach((t) => {
    const x = T[t], attAll = (x.hf + x.af + k * mA) / (x.hn + x.an + k) / mA, defAll = (x.ha + x.aa + k * mA) / (x.hn + x.an + k) / mA;
    R[t] = { attH: 0.5 * ((x.hf + k * hA) / (x.hn + k) / hA) + 0.5 * attAll, defH: 0.5 * ((x.ha + k * aA) / (x.hn + k) / aA) + 0.5 * defAll,
      attA: 0.5 * ((x.af + k * aA) / (x.an + k) / aA) + 0.5 * attAll, defA: 0.5 * ((x.aa + k * hA) / (x.an + k) / hA) + 0.5 * defAll, n: x.n };
  });
  return { hA, aA, R, n: g.length };
}

const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880, 3628800];
export function predict(Mo, home, away) {
  const H = Mo && Mo.R[home], A = Mo && Mo.R[away];
  if (!H || !A || H.n < 4 || A.n < 4) return null;
  const lH = Mo.hA * H.attH * A.defA, lA = Mo.aA * A.attA * H.defH, rho = -0.08;
  const ps = (l, n) => (Math.exp(-l) * Math.pow(l, n)) / FACT[n];
  const tau = (i, j) => (i === 0 && j === 0 ? 1 - lH * lA * rho : i === 0 && j === 1 ? 1 + lH * rho : i === 1 && j === 0 ? 1 + lA * rho : i === 1 && j === 1 ? 1 - rho : 1);
  const G = []; let tot = 0;
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) { const p = ps(lH, i) * ps(lA, j) * tau(i, j); G.push([i, j, p]); tot += p; }
  let p1 = 0, px = 0, p2 = 0, bt = 0; const ov = { 1.5: 0, 2.5: 0, 3.5: 0 };
  G.forEach(([i, j, p0]) => { const p = p0 / tot; if (i > j) p1 += p; else if (i === j) px += p; else p2 += p; if (i && j) bt += p; [1.5, 2.5, 3.5].forEach((L) => { if (i + j > L) ov[L] += p; }); });
  return { p1, px, p2, bt, ov, lH, lA };
}

// Mercados (nome na API-Football, opção) → código e texto da sugestão
export function candidates(P, h, a) {
  return [
    ['1', 'Vitória ' + h, P.p1, 'Match Winner', 'Home'], ['X', 'Empate', P.px, 'Match Winner', 'Draw'], ['2', 'Vitória ' + a, P.p2, 'Match Winner', 'Away'],
    ['1X', h + ' ou empate', P.p1 + P.px, 'Double Chance', 'Home/Draw'], ['X2', 'Empate ou ' + a, P.px + P.p2, 'Double Chance', 'Draw/Away'], ['12', h + ' ou ' + a, P.p1 + P.p2, 'Double Chance', 'Home/Away'],
    ['O15', 'Mais de 1,5 golos', P.ov[1.5], 'Goals Over/Under', 'Over 1.5'], ['O25', 'Mais de 2,5 golos', P.ov[2.5], 'Goals Over/Under', 'Over 2.5'], ['U25', 'Menos de 2,5 golos', 1 - P.ov[2.5], 'Goals Over/Under', 'Under 2.5'],
    ['O35', 'Mais de 3,5 golos', P.ov[3.5], 'Goals Over/Under', 'Over 3.5'], ['U35', 'Menos de 3,5 golos', 1 - P.ov[3.5], 'Goals Over/Under', 'Under 3.5'],
    ['BTTSY', 'Ambas marcam: sim', P.bt, 'Both Teams Score', 'Yes'], ['BTTSN', 'Ambas marcam: não', 1 - P.bt, 'Both Teams Score', 'No']
  ];
}

export function pickGame(g, P) {
  let best = null;
  candidates(P, g.h, g.a).forEach(([sel, label, p, mk, opt]) => {
    const r = g.mk && g.mk[mk] ? g.mk[mk].find((z) => z[0] === opt) : null;
    if (!r || !r[1] || !r[2]) return;
    const odd = r[1], fair = r[2];
    if (odd < 1.7 || odd > 3.5) return;
    // Se o modelo discorda do mercado em mais de 15 pontos, o mais provável é o modelo estar errado (poucos jogos, equipas de ligas diferentes)
    if (p - fair > 0.15) return;
    const pb = 0.5 * p + 0.5 * fair, ev = pb * odd - 1;
    if (ev < 0.05 || pb < 0.3) return;
    if (!best || ev > best.ev) best = { sel, label, odd, p: Math.round(pb * 1000) / 1000, model: Math.round(p * 1000) / 1000, market: fair, ev: Math.round(ev * 1000) / 1000 };
  });
  return best;
}
