// /api/af/odds?d=2026-12-05&b=8 — odds antes do jogo de todos os jogos do dia (todas as casas ou só a casa b), cache de 20 minutos
// Formato: { fixtureId: { casa: { mercado: { opção: odd } } } }
import { afGet, noKey, cachedJSON } from '../../../lib/af.js';
export async function onRequestGet(context) {
  if (!context.env.API_FOOTBALL_KEY) return noKey();
  const u = new URL(context.request.url), d = u.searchParams.get('d') || new Date().toISOString().slice(0, 10), b = (u.searchParams.get('b') || '').replace(/\D/g, '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Response('data inválida', { status: 400 });
  return cachedJSON(context, '/api/af/odds/' + d + '/' + (b || 'all') + '?v=1', 1200, async () => {
    const out = {}; let page = 1, total = 1;
    do {
      const r = await afGet(context.env, '/odds?date=' + d + '&timezone=Europe/Lisbon&page=' + page + (b ? '&bookmaker=' + b : ''));
      total = r.paging ? r.paging.total : 1;
      (r.response || []).forEach((x) => {
        const f = (out[x.fixture.id] = out[x.fixture.id] || {});
        (x.bookmakers || []).forEach((bk) => { const m = (f[bk.name] = {}); (bk.bets || []).forEach((bet) => { const o = (m[bet.name] = {}); (bet.values || []).forEach((v) => { o[v.value] = parseFloat(v.odd); }); }); });
      });
      page++;
    } while (page <= total && page <= 15);
    return { ok: true, d, pages: total, odds: out };
  });
}
