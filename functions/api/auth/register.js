// POST /api/auth/register {email, password, name, adult, terms, marketing} — conta com email e palavra-passe
import { KVof, json, hashPass, normEmail, validEmail, newId, saveUser, makeSession, publicUser, tooMany, signupOrigin } from '../../../lib/auth.js';
export async function onRequestPost(ctx) {
  try { return await handle(ctx); } catch (e) { return json({ ok: false, error: 'O servidor está ocupado. Tenta outra vez daqui a um minuto.' }, 503); }
}
async function handle({ request, env }) {
  const KV = KVof(env); if (!KV) return json({ ok: false, error: 'Base de dados ainda não configurada.' }, 503);
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, error: 'Pedido inválido.' }, 400); }
  const email = normEmail(b.email), name = String(b.name || '').trim().slice(0, 40), pass = String(b.password || '');
  if (!validEmail(email)) return json({ ok: false, error: 'Email inválido.' }, 400);
  if (pass.length < 8) return json({ ok: false, error: 'A palavra-passe precisa de pelo menos 8 caracteres.' }, 400);
  if (!name) return json({ ok: false, error: 'Escreve o nome que queres mostrar no ranking.' }, 400);
  if (!b.adult || !b.terms) return json({ ok: false, error: 'Tens de confirmar que tens 18 anos ou mais e aceitar os termos.' }, 400);
  if (await tooMany(KV, 'reg:' + (request.headers.get('CF-Connecting-IP') || ''), 10, 3600)) return json({ ok: false, error: 'Demasiadas tentativas. Tenta daqui a uma hora.' }, 429);
  if (await KV.get('email:' + email)) return json({ ok: false, error: 'Já existe uma conta com este email. Entra com ele.' }, 409);
  const u = { id: newId(), email, name, provider: 'email', pass: await hashPass(pass), adult: true, terms: new Date().toISOString(), marketing: !!b.marketing, created: new Date().toISOString(), ...signupOrigin(request, b) };
  await saveUser(KV, u);
  return json({ ok: true, user: publicUser(u) }, 200, { 'Set-Cookie': await makeSession(KV, u.id) });
}
