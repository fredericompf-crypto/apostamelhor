// PUT /api/me/picks — guarda os prognósticos do utilizador no servidor.
// Só aceita prognósticos para jogos que ainda não começaram; depois do início ficam trancados.
import { json, currentUser, KVof } from '../../../lib/auth.js';
import { fixturesIndex, settle } from '../../../lib/contest.js';
export async function onRequestPut({ request, env }) {
  const u = await currentUser(request, env);
  if (!u) return json({ ok: false, error: 'Inicia sessão.' }, 401);
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, error: 'Pedido inválido.' }, 400); }
  const KV = KVof(env), idx = await fixturesIndex(env);
  const doc = (await KV.get('picks:' + u.id, 'json')) || { picks: {} };
  doc.name = u.name; doc.uid = u.id;
  const now = Date.now(); let saved = 0, locked = 0;
  Object.entries((b && b.picks) || {}).slice(0, 60).forEach(([rawId, p]) => {
    const id = String(rawId).replace(/^x/, '');
    if (!/^\d{3,9}$/.test(id) || !p || [0, 1, 2].indexOf(p.i) < 0) return;
    const m = idx[id];
    if (!m || Date.parse(m.utcDate) <= now || (doc.picks[id] && doc.picks[id].pts != null)) { if (doc.picks[id]) locked++; return; }
    const h = p.h == null ? null : Math.max(0, Math.min(9, parseInt(p.h, 10) || 0)), a = p.a == null ? null : Math.max(0, Math.min(9, parseInt(p.a, 10) || 0));
    doc.picks[id] = { i: p.i, h, a, t: now };
    saved++;
  });
  // Prognósticos que o utilizador tirou (antes do jogo começar) são apagados
  Object.keys(doc.picks).forEach((id) => { const m = idx[id]; const sent = b.picks && (b.picks[id] || b.picks['x' + id]); if (!sent && m && Date.parse(m.utcDate) > now && doc.picks[id].pts == null) delete doc.picks[id]; });
  settle(doc, idx);
  await KV.put('picks:' + u.id, JSON.stringify(doc));
  return json({ ok: true, saved, locked });
}
export async function onRequestGet({ request, env }) {
  const u = await currentUser(request, env);
  if (!u) return json({ ok: false, error: 'Inicia sessão.' }, 401);
  const KV = KVof(env), doc = (await KV.get('picks:' + u.id, 'json')) || { picks: {} };
  if (settle(doc, await fixturesIndex(env))) await KV.put('picks:' + u.id, JSON.stringify(doc));
  return json({ ok: true, picks: doc.picks });
}
