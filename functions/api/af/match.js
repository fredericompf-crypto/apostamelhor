// /api/af/match?id=123 — tudo o que a página de um jogo precisa para as ligas da API-Football:
// resultado, eventos, estatísticas do jogo, onzes, previsão, forma e confrontos diretos (2 pedidos à API).
// Cache: ao vivo 60 s, terminado 6 h, por jogar 30 min.
import { afGet, noKey } from '../../../lib/af.js';
import { JSON_H } from '../../../lib/cf-shared.js';
const LIVE = ['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT', 'SUSP'], DONE = ['FT', 'AET', 'PEN', 'AWD', 'WO'];
const num = (v) => (v == null || v === '' ? null : parseFloat(String(v).replace('%', '')));
const teamBlock = (t) => {
  if (!t) return null;
  const L = t.league || {}, g = L.goals || {}, fx = L.fixtures || {};
  return {
    name: t.name, form: (L.form || '').slice(-5),
    played: fx.played ? fx.played.total : null, wins: fx.wins ? fx.wins.total : null, draws: fx.draws ? fx.draws.total : null, loses: fx.loses ? fx.loses.total : null,
    gf: g.for && g.for.average ? num(g.for.average.total) : null, ga: g.against && g.against.average ? num(g.against.average.total) : null,
    gfH: g.for && g.for.average ? num(g.for.average.home) : null, gfA: g.for && g.for.average ? num(g.for.average.away) : null,
    gaH: g.against && g.against.average ? num(g.against.average.home) : null, gaA: g.against && g.against.average ? num(g.against.average.away) : null,
    cs: L.clean_sheet ? L.clean_sheet.total : null, fts: L.failed_to_score ? L.failed_to_score.total : null,
    l5: t.last_5 ? { form: num(t.last_5.form), att: num(t.last_5.att), def: num(t.last_5.def), gf: t.last_5.goals && t.last_5.goals.for ? num(t.last_5.goals.for.average) : null, ga: t.last_5.goals && t.last_5.goals.against ? num(t.last_5.goals.against.average) : null } : null
  };
};
export async function onRequestGet(context) {
  const env = context.env;
  if (!env.API_FOOTBALL_KEY) return noKey();
  const id = new URL(context.request.url).searchParams.get('id') || '';
  if (!/^\d{3,10}$/.test(id)) return new Response(JSON.stringify({ ok: false, error: 'id inválido' }), { status: 400, headers: JSON_H });
  const cache = caches.default, key = new Request(new URL(context.request.url).origin + '/api/af/match/' + id + '?v=2');
  const hit = await cache.match(key);
  if (hit) return hit;
  let out, ttl = 60;
  try {
    const [fr, pr] = await Promise.all([afGet(env, '/fixtures?id=' + id, { noRetry: true }), afGet(env, '/predictions?fixture=' + id, { noRetry: true }).catch(() => null)]);
    const x = (fr.response || [])[0];
    if (!x) throw new Error('jogo não encontrado');
    const st = x.fixture.status.short, hid = x.teams.home.id;
    ttl = LIVE.indexOf(st) >= 0 ? 60 : DONE.indexOf(st) >= 0 ? 21600 : 1800;
    const side = (tid) => (tid === hid ? 'h' : 'a');
    const p = pr && pr.response && pr.response[0];
    const stats = {};
    (x.statistics || []).forEach((s) => { stats[side(s.team.id)] = (s.statistics || []).map((z) => [z.type, z.value]); });
    out = {
      ok: true, id: +id, st, min: x.fixture.status.elapsed, extra: x.fixture.status.extra || null, utc: x.fixture.date,
      venue: x.fixture.venue ? [x.fixture.venue.name, x.fixture.venue.city].filter(Boolean).join(', ') : '', referee: x.fixture.referee || '',
      lg: { id: x.league.id, name: x.league.name, country: x.league.country, round: x.league.round },
      home: { id: hid, name: x.teams.home.name, logo: x.teams.home.logo }, away: { id: x.teams.away.id, name: x.teams.away.name, logo: x.teams.away.logo },
      score: [x.goals.home, x.goals.away], ht: x.score && x.score.halftime ? [x.score.halftime.home, x.score.halftime.away] : null,
      ev: (x.events || []).map((e) => ({ t: e.time.elapsed, x: e.time.extra || null, s: side(e.team.id), type: e.type, det: e.detail, pl: e.player ? e.player.name : '', as: e.assist ? e.assist.name : '' })),
      stats,
      lineups: (x.lineups || []).map((l) => ({ s: side(l.team.id), form: l.formation || '', coach: l.coach ? l.coach.name : '', xi: (l.startXI || []).map((z) => [z.player.number, z.player.name, z.player.pos]), subs: (l.substitutes || []).map((z) => [z.player.number, z.player.name]) })),
      pred: p ? {
        win: p.predictions && p.predictions.percent ? [num(p.predictions.percent.home), num(p.predictions.percent.draw), num(p.predictions.percent.away)] : null,
        advice: p.predictions ? p.predictions.advice || '' : '', uo: p.predictions ? p.predictions.under_over || '' : '',
        goals: p.predictions && p.predictions.goals ? [p.predictions.goals.home, p.predictions.goals.away] : null,
        winner: p.predictions && p.predictions.winner ? { name: p.predictions.winner.name, comment: p.predictions.winner.comment } : null,
        cmp: p.comparison ? Object.fromEntries(Object.entries(p.comparison).map(([k, v]) => [k, [num(v.home), num(v.away)]])) : null,
        h: teamBlock(p.teams && p.teams.home), a: teamBlock(p.teams && p.teams.away)
      } : null,
      h2h: p && p.h2h ? p.h2h.filter((g) => DONE.indexOf(g.fixture.status.short) >= 0).sort((a, b) => (a.fixture.date < b.fixture.date ? 1 : -1)).slice(0, 6)
        .map((g) => ({ id: g.fixture.id, d: g.fixture.date.slice(0, 10), h: g.teams.home.name, a: g.teams.away.name, sc: [g.goals.home, g.goals.away], lg: g.league.name })) : []
    };
  } catch (e) {
    out = { ok: false, error: String(e.message || e) }; ttl = 30;
  }
  const res = new Response(JSON.stringify(out), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=' + ttl } });
  context.waitUntil(cache.put(key, res.clone()));
  return res;
}
