// /api/stats/registos — só números (sem emails nem nomes): total de registos no apostamelhor, por dia e por forma de registo
import { KVof, json } from '../../../lib/auth.js';
export async function onRequestGet({ env }) {
  const KV = KVof(env); if (!KV) return json({ ok: false }, 503);
  let total = 0, cursor; const dia = {}, via = {};
  do {
    const r = await KV.list({ prefix: 'user:', cursor });
    for (const k of r.keys) { const u = await KV.get(k.name, 'json'); if (!u) continue; total++; const d = String(u.created || '').slice(0, 10) || '?'; dia[d] = (dia[d] || 0) + 1; const p = u.provider || 'email'; via[p] = (via[p] || 0) + 1; }
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor && total < 50000);
  const ult = Object.keys(dia).sort().reverse().slice(0, 14).map((d) => ({ d, n: dia[d] }));
  return new Response(JSON.stringify({ ok: true, total, por_forma: via, ultimos_dias: ult }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
