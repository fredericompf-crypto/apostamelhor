// /api/squads?c=PPL — plantéis e treinadores de todas as equipas de uma liga (plano Deep Data), cache de 12 horas
import { JSON_H, CACHE_VER, fdGet } from '../../lib/cf-shared.js';
const OK = ['PPL', 'PL', 'PD', 'SA', 'BL1', 'FL1', 'DED', 'ELC', 'BSA', 'CL'];

export async function onRequestGet(context) {
  const token = context.env.FOOTBALL_DATA_TOKEN;
  const c = (new URL(context.request.url).searchParams.get('c') || '').toUpperCase();
  if (!OK.includes(c)) return new Response(JSON.stringify({ ok: false, error: 'competição inválida' }), { status: 400, headers: JSON_H });
  if (!token) return new Response(JSON.stringify({ ok: false, error: 'FOOTBALL_DATA_TOKEN em falta' }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  const cache = caches.default;
  const key = new Request(new URL(context.request.url).origin + '/api/squads/' + c + '?v=' + CACHE_VER);
  const hit = await cache.match(key);
  if (hit) return hit;
  try {
    const d = await fdGet(token, '/competitions/' + c + '/teams');
    const body = { ok: true, c, teams: (d.teams || []).map((t) => ({
      name: t.name, short: t.shortName || t.name, venue: t.venue || '', founded: t.founded || null, colors: t.clubColors || '',
      coach: t.coach && t.coach.name ? { n: t.coach.name, nat: t.coach.nationality || '' } : null,
      squad: (t.squad || []).map((p) => ({ n: p.name, pos: p.position || '', dob: p.dateOfBirth || '', nat: p.nationality || '', sh: p.shirtNumber != null ? p.shirtNumber : null }))
    })) };
    const res = new Response(JSON.stringify(body), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=43200' } });
    context.waitUntil(cache.put(key, res.clone()));
    return res;
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e.message || e) }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  }
}
