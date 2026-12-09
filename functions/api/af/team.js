// /api/af/team?id=211 (ou ?name=Benfica) — ficha de qualquer equipa da API-Football:
// dados do clube, classificações, estatísticas da época na liga principal, últimos 10 jogos e próximos 5. Cache 3 h.
import { afGet, noKey, cachedJSON } from '../../../lib/af.js';
import { JSON_H } from '../../../lib/cf-shared.js';
const num = (v) => (v == null || v === '' ? null : parseFloat(String(v).replace('%', '')));
const fx = (x, tid) => ({ id: x.fixture.id, utc: x.fixture.date, st: x.fixture.status.short, lg: x.league.name, lgId: x.league.id, round: x.league.round, h: x.teams.home.name, a: x.teams.away.name, hId: x.teams.home.id, aId: x.teams.away.id, hg: x.goals.home, ag: x.goals.away, home: x.teams.home.id === tid });

export async function onRequestGet(context) {
  const env = context.env;
  if (!env.API_FOOTBALL_KEY) return noKey();
  const u = new URL(context.request.url);
  let id = parseInt(u.searchParams.get('id') || '', 10);
  const name = (u.searchParams.get('name') || '').trim().slice(0, 60);
  if (!id && name.length >= 3) {
    const r = await cachedJSON(context, '/api/af/team-search/' + encodeURIComponent(name.toLowerCase()) + '?v=1', 604800, async () => {
      const s = await afGet(env, '/teams?search=' + encodeURIComponent(name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ]/g, ' ').trim()), { noRetry: true });
      const list = (s.response || []).map((x) => x.team).filter((t) => !t.national);
      const exact = list.find((t) => t.name.toLowerCase() === name.toLowerCase()) || list[0];
      return { ok: !!exact, id: exact ? exact.id : null };
    });
    const j = await r.json().catch(() => null);
    id = j && j.id;
  }
  if (!id) return new Response(JSON.stringify({ ok: false, error: 'Equipa não encontrada' }), { status: 404, headers: JSON_H });
  return cachedJSON(context, '/api/af/team/' + id + '?v=1', 10800, async () => {
    const [ti, last, next, stand] = await Promise.all([
      afGet(env, '/teams?id=' + id, { noRetry: true }), afGet(env, '/fixtures?team=' + id + '&last=10', { noRetry: true }),
      afGet(env, '/fixtures?team=' + id + '&next=5', { noRetry: true }), afGet(env, '/standings?team=' + id + '&season=' + (new Date().getMonth() >= 6 ? new Date().getFullYear() : new Date().getFullYear() - 1), { noRetry: true }).catch(() => ({ response: [] }))
    ]);
    const T = (ti.response || [])[0];
    if (!T) throw new Error('Equipa não encontrada');
    const L = (last.response || []).map((x) => fx(x, id)).sort((a, b) => (a.utc < b.utc ? 1 : -1));
    const N = (next.response || []).map((x) => fx(x, id)).sort((a, b) => (a.utc < b.utc ? -1 : 1));
    // Liga principal: a competição de liga com mais jogos recentes
    const cnt = {}; (last.response || []).forEach((x) => { if (x.league.type === 'League' || !/cup|ta[cç]a|copa|coupe|pokal|champions|europa|conference/i.test(x.league.name)) cnt[x.league.id] = (cnt[x.league.id] || 0) + 1; });
    const mainLg = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    const mainX = (last.response || []).find((x) => String(x.league.id) === mainLg);
    let stats = null;
    if (mainX) {
      const sr = await afGet(env, '/teams/statistics?team=' + id + '&league=' + mainLg + '&season=' + mainX.league.season, { noRetry: true }).catch(() => null);
      const S = sr && sr.response;
      if (S && S.fixtures) {
        const sumCards = (c) => Object.values(c || {}).reduce((a, v) => a + (v && v.total ? v.total : 0), 0);
        stats = {
          lg: S.league.name, season: S.league.season, form: (S.form || '').slice(-10),
          pl: [S.fixtures.played.home, S.fixtures.played.away, S.fixtures.played.total], w: [S.fixtures.wins.home, S.fixtures.wins.away, S.fixtures.wins.total],
          d: [S.fixtures.draws.home, S.fixtures.draws.away, S.fixtures.draws.total], l: [S.fixtures.loses.home, S.fixtures.loses.away, S.fixtures.loses.total],
          gf: [S.goals.for.total.home, S.goals.for.total.away, S.goals.for.total.total], ga: [S.goals.against.total.home, S.goals.against.total.away, S.goals.against.total.total],
          gfa: num(S.goals.for.average.total), gaa: num(S.goals.against.average.total),
          cs: S.clean_sheet ? S.clean_sheet.total : null, fts: S.failed_to_score ? S.failed_to_score.total : null,
          yc: sumCards(S.cards && S.cards.yellow), rc: sumCards(S.cards && S.cards.red),
          pen: S.penalty ? [S.penalty.scored.total, S.penalty.missed.total] : null,
          bigW: S.biggest && S.biggest.wins ? [S.biggest.wins.home, S.biggest.wins.away] : null, streak: S.biggest && S.biggest.streak ? [S.biggest.streak.wins, S.biggest.streak.draws, S.biggest.streak.loses] : null,
          lineup: S.lineups && S.lineups[0] ? S.lineups[0].formation : ''
        };
      }
    }
    const standings = [];
    (stand.response || []).forEach((x) => (x.league.standings || []).forEach((grp) => grp.forEach((r) => { if (r.team.id === id) standings.push({ lg: x.league.name, lgId: x.league.id, group: r.group, rank: r.rank, pts: r.points, pl: r.all.played, gd: r.goalsDiff, form: r.form || '' }); })));
    return { ok: true, id, name: T.team.name, logo: T.team.logo, country: T.team.country, founded: T.team.founded, venue: T.venue ? { name: T.venue.name, city: T.venue.city, cap: T.venue.capacity } : null, standings, stats, last: L, next: N };
  });
}
