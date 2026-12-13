// /api/tips/crests?d=AAAA-MM-DD — emblemas das equipas das apostas de um dia: { ok, c: { "af123": [casa, fora], "fd456": [...] } }
// Um pedido à API-Football (até 20 jogos) e um à football-data. Guardado 7 dias.
import { JSON_H, kvGet, fdGet } from '../../../lib/cf-shared.js';
import { afGet } from '../../../lib/af.js';
export async function onRequestGet(context) {
  const env = context.env, d = new URL(context.request.url).searchParams.get('d') || '';
  const out = (o, ttl) => new Response(JSON.stringify(o), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=' + ttl } });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return out({ ok: false }, 60);
  const cache = caches.default, key = new Request('https://apostamelhor.pt/__tcrests/' + d);
  const hit = await cache.match(key); if (hit) return out(await hit.json(), 3600);
  const day = await kvGet(env, 'tips_' + d), c = {};
  const picks = (day && day.picks) || [], af = picks.filter((p) => p.src === 'af').map((p) => p.id), fd = picks.filter((p) => p.src !== 'af').map((p) => p.id);
  try { if (af.length) { const r = await afGet(env, '/fixtures?ids=' + af.slice(0, 20).join('-'), { noRetry: true }); (r.response || []).forEach((f) => { c['af' + f.fixture.id] = [f.teams.home.logo, f.teams.away.logo]; }); } } catch (e) {}
  try { if (fd.length) { const r = await fdGet(env.FOOTBALL_DATA_TOKEN, '/matches?ids=' + fd.join(',')); (r.matches || []).forEach((m) => { const cr = (t) => (t && t.id ? 'https://apostamelhor.pt/api/crest-img?id=' + t.id : ''); c['fd' + m.id] = [cr(m.homeTeam), cr(m.awayTeam)]; }); } } catch (e) {}
  const o = { ok: true, d, c }, full = Object.keys(c).length >= picks.length;
  context.waitUntil(cache.put(key, new Response(JSON.stringify(o), { headers: { 'Cache-Control': 'max-age=' + (full ? 604800 : 900) } })));
  return out(o, full ? 3600 : 300);
}
