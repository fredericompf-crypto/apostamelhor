// Acerta as sugestões de um dia com os resultados finais (football-data ou API-Football, aos 90 minutos) e guarda o resultado
import { fdGet, kvPut } from './cf-shared.js';
import { afGet } from './af.js';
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
export async function settleDay(context, d, day, prefix) {
  const KP = prefix || 'tips_';
  const env = context.env, token = env.FOOTBALL_DATA_TOKEN || env.FD_TOKEN || env.FOOTBALL_DATA_API_KEY;
  const open0 = day.picks.filter((p) => !p.res && Date.parse(p.utc) + 2 * 3600e3 < Date.now());
  const open = open0.filter((p) => p.src !== 'af'), openAf = open0.filter((p) => p.src === 'af');
  let changed = false;
  if (openAf.length && env.API_FOOTBALL_KEY) {
    try {
      const r = await afGet(env, '/fixtures?ids=' + openAf.slice(0, 20).map((p) => p.id).join('-'), { noRetry: true });
      (r.response || []).forEach((x) => {
        const p = day.picks.find((z) => z.src === 'af' && z.id === x.fixture.id);
        if (!p) return;
        const stt = x.fixture.status.short;
        if (['PST', 'CANC', 'ABD', 'AWD', 'WO'].indexOf(stt) >= 0) { p.res = 'V'; changed = true; return; }
        const ft = x.score && x.score.fulltime;
        if (['FT', 'AET', 'PEN'].indexOf(stt) < 0 || !ft || ft.home == null) return;
        p.score = ft.home + '–' + ft.away; p.res = won(p.sel, ft.home, ft.away) ? 'W' : 'L'; changed = true;
      });
    } catch (e) { /* tenta outra vez */ }
  }
  if (!open.length || !token) { if (changed) context.waitUntil(kvPut(env, KP + d, day)); return day; }
  try {
    const r = await fdGet(token, '/matches?ids=' + open.map((p) => p.id).join(','));
    (r.matches || []).forEach((m) => {
      const p = day.picks.find((x) => x.src !== 'af' && x.id === m.id);
      if (!p) return;
      if (['CANCELLED', 'POSTPONED', 'SUSPENDED', 'AWARDED'].indexOf(m.status) >= 0) { p.res = 'V'; changed = true; return; } // anulada: devolve a aposta
      if (m.status !== 'FINISHED' || !m.score || !m.score.fullTime || m.score.fullTime.home == null) return;
      const h = m.score.fullTime.home, a = m.score.fullTime.away;
      p.score = h + '–' + a; p.res = won(p.sel, h, a) ? 'W' : 'L'; changed = true;
    });
    if (changed) context.waitUntil(kvPut(env, KP + d, day));
  } catch (e) { /* tenta outra vez na próxima visita */ }
  return day;
}
