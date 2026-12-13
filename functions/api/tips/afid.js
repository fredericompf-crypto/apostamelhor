// /api/tips/afid?id=<id football-data> — encontra o mesmo jogo na API-Football (mesma hora de início e nomes parecidos),
// para a ficha de jogo ter estatísticas ao vivo também nas ligas que vêm da football-data. Resposta: { ok, af: 123 | null }
import { JSON_H, fdGet } from '../../../lib/cf-shared.js';
import { afGet } from '../../../lib/af.js';
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\b(fc|cf|ac|afc|sc|ssc|as|ss|us|rc|cd|ud|sd|sv|vfb|vfl|tsg|bv|fk|sk|club|de|calcio|football|futebol|clube)\b/g, ' ').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2);
const like = (a, b) => { const A = norm(a), B = norm(b); return A.some((w) => B.some((v) => v === w || (w.length > 4 && (v.startsWith(w) || w.startsWith(v))))); };
export async function onRequestGet(context) {
  const env = context.env, id = (new URL(context.request.url).searchParams.get('id') || '').replace(/\D/g, '');
  const out = (o) => new Response(JSON.stringify(o), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=3600' } });
  if (!id || !env.FOOTBALL_DATA_TOKEN || !env.API_FOOTBALL_KEY) return out({ ok: false, af: null });
  const cache = caches.default, key = new Request('https://apostamelhor.pt/__afid/' + id);
  const hit = await cache.match(key); if (hit) return out(await hit.json());
  let af = null;
  try {
    const m = await fdGet(env.FOOTBALL_DATA_TOKEN, '/matches/' + id), t = Date.parse(m.utcDate), d = m.utcDate.slice(0, 10);
    const dk = new Request('https://apostamelhor.pt/__afday/' + d); let list;
    const dh = await cache.match(dk);
    if (dh) list = await dh.json();
    else { const r = await afGet(env, '/fixtures?date=' + d + '&timezone=UTC', { noRetry: true }); list = (r.response || []).map((f) => [f.fixture.id, f.fixture.timestamp, f.teams.home.name, f.teams.away.name]); context.waitUntil(cache.put(dk, new Response(JSON.stringify(list), { headers: { 'Cache-Control': 'max-age=1800' } }))); }
    const H = [m.homeTeam.name, m.homeTeam.shortName].join(' '), A = [m.awayTeam.name, m.awayTeam.shortName].join(' ');
    const f = list.find((x) => Math.abs(x[1] * 1000 - t) <= 15 * 60e3 && like(H, x[2]) && like(A, x[3])) || list.find((x) => Math.abs(x[1] * 1000 - t) <= 15 * 60e3 && (like(H, x[2]) || like(A, x[3])));
    af = f ? f[0] : null;
  } catch (e) { return out({ ok: false, af: null }); }
  const o = { ok: true, af };
  context.waitUntil(cache.put(key, new Response(JSON.stringify(o), { headers: { 'Cache-Control': 'max-age=' + (af ? 86400 : 1800) } })));
  return out(o);
}
