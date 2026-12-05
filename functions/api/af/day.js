// /api/af/day?d=2026-12-05 — todos os jogos do dia em todas as competições (cache de 3 minutos)
import { afGet, noKey, cachedJSON } from '../../../lib/af.js';
export async function onRequestGet(context) {
  if (!context.env.API_FOOTBALL_KEY) return noKey();
  const d = new URL(context.request.url).searchParams.get('d') || new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Response('data inválida', { status: 400 });
  return cachedJSON(context, '/api/af/day/' + d + '?v=1', 180, async () => {
    const r = await afGet(context.env, '/fixtures?date=' + d + '&timezone=Europe/Lisbon');
    return { ok: true, d, matches: (r.response || []).map((x) => ({
      id: x.fixture.id, utcDate: x.fixture.date, st: x.fixture.status.short, min: x.fixture.status.elapsed, extra: x.fixture.status.extra || null,
      lg: { id: x.league.id, name: x.league.name, country: x.league.country, flag: x.league.flag, logo: x.league.logo, round: x.league.round },
      home: { id: x.teams.home.id, name: x.teams.home.name, logo: x.teams.home.logo }, away: { id: x.teams.away.id, name: x.teams.away.name, logo: x.teams.away.logo },
      score: [x.goals.home, x.goals.away], ht: x.score && x.score.halftime ? [x.score.halftime.home, x.score.halftime.away] : null, venue: x.fixture.venue ? x.fixture.venue.name : ''
    })) };
  });
}
