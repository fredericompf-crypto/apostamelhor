// Páginas de prognóstico por jogo (/prognosticos/...): dados, modelo e texto.
import { kvGet } from './cf-shared.js';
import { afGet, cachedJSON } from './af.js';
import { LG, season } from '../functions/api/odds-all.js';
import { leagueResults, buildModel, predict, candidates } from './valuepicks.js';
import { onRequestGet as afMatch } from '../functions/api/af/match.js';

export const LGNAME = { 94: 'Liga Portugal', 39: 'Premier League', 140: 'LaLiga', 135: 'Serie A', 78: 'Bundesliga', 61: 'Ligue 1', 2: 'Liga dos Campeões', 88: 'Eredivisie', 40: 'Championship', 71: 'Brasileirão', 3: 'Liga Europa', 848: 'Liga Conferência', 95: 'Liga 2', 96: 'Taça de Portugal', 97: 'Taça da Liga', 79: '2. Bundesliga', 141: 'LaLiga 2', 136: 'Serie B', 62: 'Ligue 2', 203: 'Süper Lig', 307: 'Liga Saudita', 144: 'Liga Belga', 179: 'Premiership (Escócia)', 45: 'FA Cup', 48: 'Taça da Liga inglesa', 143: 'Copa del Rey', 137: 'Coppa Italia', 81: 'DFB-Pokal', 66: 'Taça de França', 90: 'Taça dos Países Baixos', 181: 'Taça da Escócia', 147: 'Taça da Bélgica', 206: 'Taça da Turquia', 41: 'League One (Inglaterra)', 42: 'League Two (Inglaterra)', 180: 'Championship (Escócia)', 197: 'Super Liga (Grécia)', 318: 'Liga do Chipre', 383: 'Liga de Israel', 188: 'A-League (Austrália)', 305: 'Liga do Catar', 301: 'Liga dos Emirados', 233: 'Liga do Egito', 200: 'Botola (Marrocos)' };
export const LG_ORDER = [94, 2, 3, 848, 96, 97, 39, 140, 135, 78, 61, 95, 88, 40, 144, 179, 203, 71, 79, 141, 136, 62, 307, 45, 48, 143, 137, 81, 66, 90, 181, 147, 206, 41, 42, 180, 197, 318, 383, 188, 305, 301, 233, 200];

export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const slugify = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' e ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const lis = (utc, o) => new Intl.DateTimeFormat('pt-PT', { timeZone: 'Europe/Lisbon', ...o }).format(new Date(utc));
export const ddmmyyyy = (utc) => lis(utc, { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-');
export const slugOf = (g) => slugify(g.h) + '-vs-' + slugify(g.a) + '-' + ddmmyyyy(g.utc);
export const hora = (utc) => lis(utc, { hour: '2-digit', minute: '2-digit' });
export const dataLonga = (utc) => lis(utc, { weekday: 'long', day: 'numeric', month: 'long' });
export const odd = (v) => (v == null ? '—' : Number(v).toFixed(2).replace('.', ','));
export const pct = (p) => (p == null ? '—' : Math.round(p * 100) + '%');

// Jogos com odds num dia (UTC AAAA-MM-DD), das ligas do site
export async function gamesOfDay(env, d) {
  const out = [];
  for (const lid of Object.values(LG)) { const v = await kvGet(env, 'afodds_lg_' + d + '_' + lid); if (v && v.games) out.push(...v.games); }
  return out;
}

export async function modelFor(context, lid, d) {
  const s = season(d, lid);
  const res = await cachedJSON(context, '/api/af/league/' + lid + '/' + s + '?v=1', 21600, async () => { const g = await leagueResults(context.env, lid, s); return { ok: true, id: lid, season: s, n: g.length, g }; });
  const j = await res.json().catch(() => null);
  return j && j.ok ? { M: buildModel(j.g), g: j.g } : { M: null, g: [] };
}

export async function matchInfo(context, id) {
  const origin = new URL(context.request.url).origin;
  const r = await afMatch({ env: context.env, request: new Request(origin + '/api/af/match?id=' + id), waitUntil: (p) => context.waitUntil(p) });
  return r.json().catch(() => null);
}

// Últimos jogos de uma equipa (todas as competições), em cache 6 h
export async function lastGames(context, teamId) {
  const res = await cachedJSON(context, '/api/prog/last/' + teamId + '?v=2', 21600, async () => {
    const r = await afGet(context.env, '/fixtures?team=' + teamId + '&last=6', { noRetry: true });
    return { ok: true, g: (r.response || []).filter((x) => x.goals.home != null).map((x) => ({ id: x.fixture.id, d: x.fixture.date.slice(0, 10), h: x.teams.home.name, a: x.teams.away.name, hg: x.goals.home, ag: x.goals.away, home: x.teams.home.id === +teamId, lg: x.league.name })) };
  });
  const j = await res.json().catch(() => null);
  return j && j.ok ? j.g.sort((a, b) => (a.d < b.d ? 1 : -1)) : [];
}

// Resumo da forma a partir dos últimos jogos
export function formOf(gs) {
  const n = gs.length; if (!n) return null;
  let w = 0, dr = 0, l = 0, gf = 0, ga = 0, bt = 0, o25 = 0, cs = 0;
  const seq = gs.map((g) => { const f = g.home ? g.hg : g.ag, a = g.home ? g.ag : g.hg; gf += f; ga += a; if (f && a) bt++; if (f + a > 2) o25++; if (!a) cs++; if (f > a) { w++; return 'V'; } if (f === a) { dr++; return 'E'; } l++; return 'D'; });
  return { n, w, d: dr, l, gf: gf / n, ga: ga / n, bt: bt / n, o25: o25 / n, cs: cs / n, seq };
}

// Matriz de resultados (Poisson + Dixon-Coles) para o resultado mais provável
export function topScores(lH, lA) {
  const F = [1, 1, 2, 6, 24, 120, 720, 5040], rho = -0.08, out = [];
  const ps = (l, n) => (Math.exp(-l) * Math.pow(l, n)) / F[n];
  const tau = (i, j) => (i === 0 && j === 0 ? 1 - lH * lA * rho : i === 0 && j === 1 ? 1 + lH * rho : i === 1 && j === 0 ? 1 + lA * rho : i === 1 && j === 1 ? 1 - rho : 1);
  let tot = 0; for (let i = 0; i <= 7; i++) for (let j = 0; j <= 7; j++) { const p = ps(lH, i) * ps(lA, j) * tau(i, j); out.push([i, j, p]); tot += p; }
  return out.map(([i, j, p]) => [i, j, p / tot]).sort((a, b) => b[2] - a[2]).slice(0, 3);
}

// Previsão mostrada = 80% mercado (odds sem margem) + 20% modelo, com golos esperados reajustados ao 1X2 (igual ao site)
export function mixMarket(P, g) {
  const W = 0.2, get = (mk, o) => { const z = ((g.mk && g.mk[mk]) || []).find((x) => x[0] === o); return z && z[2] > 0 && z[2] < 1 ? z[2] : null; };
  const q = ['Home', 'Draw', 'Away'].map((k) => get('Match Winner', k));
  if (!P || q.some((x) => x == null)) return P;
  const sq = q[0] + q[1] + q[2], t = [P.p1, P.px, P.p2].map((x, i) => W * x + (1 - W) * q[i] / sq), ou = get('Goals Over/Under', 'Over 2.5');
  let T = P.lH + P.lA;
  if (ou) { const o = W * P.ov[2.5] + (1 - W) * ou; let a = 0.3, b = 8; for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if (1 - Math.exp(-c) * (1 + c + c * c / 2) < o) a = c; else b = c; } T = (a + b) / 2; }
  const dif = (lh, la) => { const A = [Math.exp(-lh)], B = [Math.exp(-la)]; for (let i = 1; i < 10; i++) { A.push(A[i - 1] * lh / i); B.push(B[i - 1] * la / i); } let s = 0; for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) if (i !== j) s += (i > j ? 1 : -1) * A[i] * B[j]; return s; };
  let a = 0.02, b = 0.98; for (let i = 0; i < 22; i++) { const c = (a + b) / 2; if (dif(T * c, T * (1 - c)) < t[0] - t[2]) a = c; else b = c; }
  const s1 = (a + b) / 2;
  return { ...P, p1: t[0], px: t[1], p2: t[2], lH: T * s1, lA: T * (1 - s1) };
}

// Escolhe até 3 prognósticos de mercados diferentes (resultado, golos, ambas marcam)
export function picksFor(g, P) {
  const grp = { '1': 'r', X: 'r', '2': 'r', '1X': 'r', X2: 'r', '12': 'r', O15: 'g', O25: 'g', U25: 'g', O35: 'g', U35: 'g', BTTSY: 'b', BTTSN: 'b' };
  const rows = [];
  const cands = P ? candidates(P, g.h, g.a) : candidates({ p1: 0, px: 0, p2: 0, bt: 0, ov: { 1.5: 0, 2.5: 0, 3.5: 0 } }, g.h, g.a);
  cands.forEach(([sel, label, p, mk, opt]) => {
    const r = g.mk && g.mk[mk] ? g.mk[mk].find((z) => z[0] === opt) : null;
    if (!r || !r[1] || !r[2]) return;
    const o = r[1], fair = r[2], pb = P ? 0.5 * p + 0.5 * fair : fair, ev = pb * o - 1;
    if (o < 1.3 || o > 5 || pb < 0.38) return;
    // Modelo e mercado muito em desacordo (para cima ou para baixo): não arriscamos
    if (P && Math.abs(p - fair) > 0.15) return;
    if (ev < -0.06) return;
    rows.push({ sel, label, odd: o, fair, model: P ? p : null, p: pb, ev, grp: grp[sel] });
  });
  // Ordena por valor esperado, mas exige probabilidade razoável: um prognóstico tem de ser provável, não só ter valor
  rows.sort((a, b) => b.ev + b.p * 0.15 - (a.ev + a.p * 0.15));
  const seen = {}, out = [];
  rows.forEach((r) => { if (out.length < 3 && !seen[r.grp]) { seen[r.grp] = 1; out.push(r); } });
  // Se o modelo e o mercado não se entendem em nenhum mercado, segue só o consenso das casas
  if (!out.length && P) return picksFor(g, null);
  return out;
}

// Todas as odds mostradas na tabela
export function oddsTable(g, P) {
  const rows = [];
  const add = (title, mk, opts) => {
    const list = (g.mk && g.mk[mk]) || [];
    const r = opts.map(([opt, lab, pm]) => { const z = list.find((x) => x[0] === opt); return z ? { lab, odd: z[1], fair: z[2], model: pm } : null; }).filter(Boolean);
    if (r.length) rows.push({ title, r });
  };
  add('Resultado final (1X2)', 'Match Winner', [['Home', g.h, P && P.p1], ['Draw', 'Empate', P && P.px], ['Away', g.a, P && P.p2]]);
  add('Dupla hipótese', 'Double Chance', [['Home/Draw', '1X', P && P.p1 + P.px], ['Draw/Away', 'X2', P && P.px + P.p2], ['Home/Away', '12', P && P.p1 + P.p2]]);
  add('Total de golos 2,5', 'Goals Over/Under', [['Over 2.5', 'Mais de 2,5', P && P.ov[2.5]], ['Under 2.5', 'Menos de 2,5', P && 1 - P.ov[2.5]]]);
  add('Total de golos 1,5 / 3,5', 'Goals Over/Under', [['Over 1.5', 'Mais de 1,5', P && P.ov[1.5]], ['Over 3.5', 'Mais de 3,5', P && P.ov[3.5]], ['Under 3.5', 'Menos de 3,5', P && 1 - P.ov[3.5]]]);
  add('Ambas marcam', 'Both Teams Score', [['Yes', 'Sim', P && P.bt], ['No', 'Não', P && 1 - P.bt]]);
  return rows;
}
