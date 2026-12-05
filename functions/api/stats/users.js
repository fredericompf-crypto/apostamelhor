// GET /api/stats/users — só números (sem emails nem nomes): contas registadas e quantas aceitaram receber emails
import { KVof, json } from '../../../lib/auth.js';
export async function onRequestGet({ env }) {
  const KV = KVof(env); if (!KV) return json({ ok: false, error: 'Base de dados não configurada.' }, 503);
  let cursor, users = 0, marketing = 0, google = 0, today = 0; const d0 = new Date().toISOString().slice(0, 10);
  do {
    const r = await KV.list({ prefix: 'user:', cursor });
    for (const k of r.keys) {
      users++;
      const u = await KV.get(k.name, 'json');
      if (u) { if (u.marketing) marketing++; if (u.provider === 'google') google++; if ((u.created || '').slice(0, 10) === d0) today++; }
    }
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor && users < 5000);
  return json({ ok: true, users, today, marketing, google });
}
