// POST /api/auth/login {email, password}
import { KVof, json, hashPass, normEmail, makeSession, publicUser, tooMany } from '../../../lib/auth.js';
export async function onRequestPost(ctx) {
  try { return await handle(ctx); } catch (e) { return json({ ok: false, error: 'O servidor está ocupado. Tenta outra vez daqui a um minuto.' }, 503); }
}
async function handle({ request, env }) {
  const KV = KVof(env); if (!KV) return json({ ok: false, error: 'Base de dados ainda não configurada.' }, 503);
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, error: 'Pedido inválido.' }, 400); }
  const email = normEmail(b.email);
  if (await tooMany(KV, 'login:' + email, 10, 900)) return json({ ok: false, error: 'Demasiadas tentativas. Tenta daqui a 15 minutos.' }, 429);
  const id = await KV.get('email:' + email), u = id ? await KV.get('user:' + id, 'json') : null;
  if (!u || !u.pass) return json({ ok: false, error: u ? 'Esta conta foi criada com o Google. Usa «Continuar com Google».' : 'Email ou palavra-passe errados.' }, 401);
  const h = await hashPass(String(b.password || ''), u.pass.salt);
  if (h.hash !== u.pass.hash) return json({ ok: false, error: 'Email ou palavra-passe errados.' }, 401);
  return json({ ok: true, user: publicUser(u) }, 200, { 'Set-Cookie': await makeSession(KV, u.id) });
}
