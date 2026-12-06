// GET /api/admin/users — lista de registos (só para os emails de administração). ?format=csv descarrega para Excel
import { KVof, json, currentUser } from '../../../lib/auth.js';
const ADMINS = ['afiliados@apostamelhor.pt', 'fredericompf@gmail.com'];
export async function onRequestGet({ request, env }) {
  const KV = KVof(env); if (!KV) return json({ ok: false, error: 'Base de dados não configurada.' }, 503);
  const me = await currentUser(request, env);
  if (!me) return json({ ok: false, error: 'Inicia sessão.' }, 401);
  if (ADMINS.indexOf(String(me.email || '').toLowerCase()) < 0) return json({ ok: false, error: 'Sem acesso.' }, 403);
  const rows = []; let cursor;
  do {
    const r = await KV.list({ prefix: 'user:', cursor });
    for (const k of r.keys) { const u = await KV.get(k.name, 'json'); if (u) rows.push({ email: u.email || '', name: u.name || '', created: u.created || '', provider: u.provider || 'email', marketing: !!u.marketing, xp: (u.game && u.game.xp) || 0 }); }
    cursor = r.list_complete ? null : r.cursor;
  } while (cursor && rows.length < 20000);
  rows.sort((a, b) => (b.created || '').localeCompare(a.created || ''));
  if (new URL(request.url).searchParams.get('format') === 'csv') {
    const esc = (v) => '"' + String(v).replace(/"/g, '""') + '"';
    const csv = '﻿' + ['Email;Nome;Data de registo;Registo por;Aceita emails'].concat(rows.map((u) => [u.email, u.name, u.created.replace('T', ' ').slice(0, 16), u.provider, u.marketing ? 'Sim' : 'Não'].map(esc).join(';'))).join('\r\n');
    return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="registos-apostamelhor.csv"', 'Cache-Control': 'no-store' } });
  }
  return json({ ok: true, total: rows.length, marketing: rows.filter((u) => u.marketing).length, rows });
}
