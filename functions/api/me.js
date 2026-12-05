// GET /api/me — utilizador com sessão iniciada, o seu jogo (XP, prognósticos…) e o ranking real
import { json, currentUser, publicUser, KVof } from '../../lib/auth.js';
export async function onRequestGet({ request, env }) {
  const u = await currentUser(request, env);
  if (!u) return json({ ok: true, user: null });
  const game = await KVof(env).get('game:' + u.id, 'json');
  return json({ ok: true, user: publicUser(u), game });
}
