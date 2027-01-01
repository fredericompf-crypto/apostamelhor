// /api/stats/registos — só números (sem emails nem nomes): total de registos no apostamelhor, por dia, por forma de registo, por país e por origem
import { KVof, json } from '../../../lib/auth.js';
// Origem legível a partir do que o site guardou no registo (utm, site de onde veio, app)
function origem(u) {
  const s = u.src;
  if (!s) return 'sem dados (registo antigo)';
  if (s.app) return 'app';
  const t = (s.s + ' ' + s.r).toLowerCase();
  if (/google|gclid/.test(t)) return s.m && /cpc|paid|ads/.test(s.m.toLowerCase()) ? 'anúncio Google' : 'pesquisa Google';
  if (/bing|duckduckgo|yahoo|ecosia/.test(t)) return 'outra pesquisa';
  if (/t\.me|telegram/.test(t)) return 'Telegram';
  if (/facebook|instagram|fb|meta/.test(t)) return s.m && /cpc|paid|ads/.test(s.m.toLowerCase()) ? 'anúncio Meta' : 'Facebook/Instagram';
  if (/tiktok/.test(t)) return 'TikTok';
  if (/tipora/.test(t)) return 'Tipora';
  if (s.s) return s.s;
  if (s.r) return s.r;
  return 'direto';
}
export async function onRequestGet({ env }) {
  const KV = KVof(env); if (!KV) return json({ ok: false }, 503);
  let total = 0, cursor; const dia = {}, via = {}, pais = {}, orig = {};
  do {
    const r = await KV.list({ prefix: 'user:', cursor });
    for (const k of r.keys) {
      const u = await KV.get(k.name, 'json'); if (!u) continue; total++;
      const d = String(u.created || '').slice(0, 10) || '?'; dia[d] = (dia[d] || 0) + 1;
      const p = u.provider || 'email'; via[p] = (via[p] || 0) + 1;
      const c = u.country || 'sem dados'; pais[c] = (pais[c] || 0) + 1;
      const o = origem(u); orig[o] = (orig[o] || 0) + 1;
    }
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor && total < 50000);
  const ult = Object.keys(dia).sort().reverse().slice(0, 14).map((d) => ({ d, n: dia[d] }));
  return new Response(JSON.stringify({ ok: true, total, por_forma: via, por_pais: pais, por_origem: orig, ultimos_dias: ult }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
