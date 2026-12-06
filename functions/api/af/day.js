// /api/af/day?d=2026-12-05 — todos os jogos do dia em todas as competições.
// Cache: hoje 90 s (resultados ao vivo), outros dias 20 min. Passa pelo servidor de IP fixo (AF_PROXY_URL).
import { afGet, noKey, cachedJSON } from '../../../lib/af.js';
export async function onRequestGet(context) {
  if (!context.env.API_FOOTBALL_KEY) return noKey();
  const d = new URL(context.request.url).searchParams.get('d') || new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Response('data inválida', { status: 400 });
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
  return cachedJSON(context, '/api/af/day/' + d + '?v=3', d === today ? 90 : 1200, async () => {
    const r = await afGet(context.env, '/fixtures?date=' + d + '&timezone=Europe/Lisbon');
    // Sem femininos, sub-idades, reservas nem particulares: a lista fica com as competições que interessam a quem aposta
    const skip = /women|femin|frauen|w-league|wsl|u1[5-9]|u2[0-3]|youth|junior|reserve|primavera|friendl|amistos/i;
    return { ok: true, d, matches: (r.response || []).filter((x) => !skip.test(x.league.name)).map((x) => ({
      id: x.fixture.id, utcDate: x.fixture.date, st: x.fixture.status.short, min: x.fixture.status.elapsed, extra: x.fixture.status.extra || null,
      lg: { id: x.league.id, name: x.league.name, country: x.league.country, flag: x.league.flag, logo: x.league.logo, round: x.league.round, season: x.league.season },
      home: { id: x.teams.home.id, name: x.teams.home.name, logo: x.teams.home.logo }, away: { id: x.teams.away.id, name: x.teams.away.name, logo: x.teams.away.logo },
      score: [x.goals.home, x.goals.away], ht: x.score && x.score.halftime ? [x.score.halftime.home, x.score.halftime.away] : null
    })) };
  });
}
