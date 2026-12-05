// POST /api/me/delete — apaga a conta e todos os dados do utilizador (exigido pela Apple e pelo RGPD)
import { json, currentUser, KVof, clearSession } from '../../../lib/auth.js';
export async function onRequestPost({ request, env }) {
  const u = await currentUser(request, env);
  if (!u) return json({ ok: false, error: 'Inicia sessão.' }, 401);
  const KV = KVof(env);
  await Promise.all(['user:' + u.id, 'email:' + u.email, 'game:' + u.id, 'lb:' + u.id].map((k) => KV.delete(k)));
  return json({ ok: true }, 200, { 'Set-Cookie': clearSession() });
}
