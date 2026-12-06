// Acerta as sugestões de um dia com os resultados finais (football-data) e guarda o resultado
import { fdGet, kvPut } from './cf-shared.js';
export function won(sel, h, a) {
  const t = h + a;
  switch (sel) {
    case '1': return h > a; case 'X': return h === a; case '2': return h < a;
    case '1X': return h >= a; case 'X2': return h <= a; case '12': return h !== a;
    case 'O15': return t > 1.5; case 'U15': return t < 1.5; case 'O25': return t > 2.5; case 'U25': return t < 2.5; case 'O35': return t > 3.5; case 'U35': return t < 3.5;
    case 'BTTSY': return h > 0 && a > 0; case 'BTTSN': return !(h > 0 && a > 0);
  }
  return false;
}
export async function settleDay(context, d, day) {
  const env = context.env, token = env.FOOTBALL_DATA_TOKEN || env.FD_TOKEN || env.FOOTBALL_DATA_API_KEY;
  const open = day.picks.filter((p) => !p.res && Date.parse(p.utc) + 2 * 3600e3 < Date.now());
  if (!open.length || !token) return day;
  try {
    const r = await fdGet(token, '/matches?ids=' + open.map((p) => p.id).join(','));
    let changed = false;
    (r.matches || []).forEach((m) => {
      const p = day.picks.find((x) => x.id === m.id);
      if (!p) return;
      if (['CANCELLED', 'POSTPONED', 'SUSPENDED', 'AWARDED'].indexOf(m.status) >= 0) { p.res = 'V'; changed = true; return; } // anulada: devolve a aposta
      if (m.status !== 'FINISHED' || !m.score || !m.score.fullTime || m.score.fullTime.home == null) return;
      const h = m.score.fullTime.home, a = m.score.fullTime.away;
      p.score = h + '–' + a; p.res = won(p.sel, h, a) ? 'W' : 'L'; changed = true;
    });
    if (changed) context.waitUntil(kvPut(env, 'tips_' + d, day));
  } catch (e) { /* tenta outra vez na próxima visita */ }
  return day;
}
