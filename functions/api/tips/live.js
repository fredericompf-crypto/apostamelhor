// /api/tips/live?d=AAAA-MM-DD — resultado ao vivo das apostas do dia que já começaram e ainda não acabaram.
// Resposta: { ok, live: { "af123": { st, min, h, a }, "fd456": {...} } }. Guardado 45 s na cache para poupar pedidos.
import { JSON_H, kvGet, fdGet } from '../../../lib/cf-shared.js';
import { afGet } from '../../../lib/af.js';
const lisbonToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
export async function onRequestGet(context) {
  const env = context.env, u = new URL(context.request.url), d = u.searchParams.get('d') || lisbonToday();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Response('{"ok":false}', { status: 400, headers: JSON_H });
  const ck = new Request('https://apostamelhor.pt/__tips_live/' + d), cache = caches.default;
  const hit = await cache.match(ck); if (hit) return new Response(hit.body, { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  const day = await kvGet(env, 'tips_' + d), live = {};
  const now = Date.now(), open = ((day && day.picks) || []).filter((p) => !p.res && Date.parse(p.utc) < now + 60e3 && now - Date.parse(p.utc) < 4 * 3600e3);
  const af = open.filter((p) => p.src === 'af').map((p) => p.id), fd = open.filter((p) => p.src !== 'af').map((p) => p.id);
  try {
    if (af.length && env.API_FOOTBALL_KEY) {
      const r = await afGet(env, '/fixtures?ids=' + af.slice(0, 20).join('-'), { noRetry: true });
      (r.response || []).forEach((f) => { live['af' + f.fixture.id] = { st: f.fixture.status.short, min: f.fixture.status.elapsed, h: f.goals.home, a: f.goals.away }; });
    }
  } catch (e) {}
  try {
    if (fd.length && env.FOOTBALL_DATA_TOKEN) {
      const r = await fdGet(env.FOOTBALL_DATA_TOKEN, '/matches?ids=' + fd.slice(0, 20).join(','));
      (r.matches || []).forEach((m) => { const ft = m.score && m.score.fullTime; const map = { IN_PLAY: 'LIVE', PAUSED: 'HT', FINISHED: 'FT', TIMED: 'NS', SCHEDULED: 'NS' }; live['fd' + m.id] = { st: map[m.status] || m.status, min: m.minute || null, h: ft ? ft.home : null, a: ft ? ft.away : null }; });
    }
  } catch (e) {}
  const body = JSON.stringify({ ok: true, d, live });
  context.waitUntil(cache.put(ck, new Response(body, { headers: { 'Cache-Control': 'max-age=45' } })));
  return new Response(body, { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
}
