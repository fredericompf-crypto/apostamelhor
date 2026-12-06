// Concurso à prova de batota: os prognósticos ficam guardados no servidor antes do jogo começar
// e os pontos são calculados aqui, com os resultados oficiais (football-data). O telemóvel não decide pontos.
import { kvGet } from './cf-shared.js';
import { weekKey } from './week.js';
export const PTS_RESULT = 10, PTS_EXACT = 25; // acertar 1X2 = 10 pontos; resultado exato = +25 (total 35)
export async function fixturesIndex(env) {
  const fx = await kvGet(env, 'fixtures_last');
  const idx = {};
  ((fx && fx.matches) || []).forEach((m) => { idx[m.id] = m; });
  return idx;
}
export function scorePick(p, m) {
  if (!m || m.status !== 'FINISHED' || !Array.isArray(m.score)) return null;
  const [h, a] = m.score, res = h > a ? 0 : h === a ? 1 : 2;
  let pts = p.i === res ? PTS_RESULT : 0;
  if (p.h != null && p.a != null && +p.h === h && +p.a === a) pts += PTS_EXACT;
  return pts;
}
// Acerta os prognósticos de um utilizador (guarda os pontos de cada jogo quando o jogo acaba)
export function settle(doc, idx) {
  let changed = false;
  Object.entries(doc.picks || {}).forEach(([id, p]) => {
    if (p.pts != null) return;
    const m = idx[id];
    const pts = scorePick(p, m);
    if (pts != null) { p.pts = pts; p.wk = weekKey(Date.parse(m.utcDate)); changed = true; }
  });
  return changed;
}
export function weekPoints(doc, wk) {
  let pts = 0, n = 0, hits = 0;
  Object.values(doc.picks || {}).forEach((p) => { if (p.pts != null && p.wk === wk) { pts += p.pts; n++; if (p.pts > 0) hits++; } });
  return { pts, n, hits };
}
