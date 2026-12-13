// POST /api/auth/google {credential, adult, terms, marketing} — entrar com Google (token do Google Identity Services, verificado aqui)
import { KVof, json, normEmail, newId, saveUser, makeSession, publicUser } from '../../../lib/auth.js';
const unb64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function verifyGoogle(token, clientId) {
  const [h, p, s] = String(token || '').split('.');
  if (!h || !p || !s) throw new Error('token');
  const head = JSON.parse(new TextDecoder().decode(unb64u(h))), pay = JSON.parse(new TextDecoder().decode(unb64u(p)));
  const certs = await fetch('https://www.googleapis.com/oauth2/v3/certs', { cf: { cacheTtl: 3600, cacheEverything: true } }).then((r) => r.json());
  const jwk = (certs.keys || []).find((k) => k.kid === head.kid);
  if (!jwk) throw new Error('kid');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, unb64u(s), new TextEncoder().encode(h + '.' + p));
  if (!ok) throw new Error('assinatura');
  if (pay.aud !== clientId || !['accounts.google.com', 'https://accounts.google.com'].includes(pay.iss) || pay.exp < Date.now() / 1000 || !pay.email_verified) throw new Error('claims');
  return pay;
}
export async function onRequestPost(ctx) {
  try { return await handle(ctx); } catch (e) { return json({ ok: false, error: 'O servidor está ocupado. Tenta outra vez daqui a um minuto.' }, 503); }
}
async function handle({ request, env }) {
  const KV = KVof(env); if (!KV) return json({ ok: false, error: 'Base de dados ainda não configurada.' }, 503);
  if (!env.GOOGLE_CLIENT_ID) return json({ ok: false, error: 'Entrar com Google ainda não está configurado.' }, 503);
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, error: 'Pedido inválido.' }, 400); }
  let g; try { g = await verifyGoogle(b.credential, env.GOOGLE_CLIENT_ID); } catch (e) { return json({ ok: false, error: 'Não foi possível confirmar a conta Google.' }, 401); }
  const email = normEmail(g.email), id = await KV.get('email:' + email);
  let u = id ? await KV.get('user:' + id, 'json') : null;
  if (!u) {
    if (!b.adult || !b.terms) return json({ ok: false, needConsent: true, error: 'Confirma que tens 18 anos ou mais e aceita os termos para criar a conta.' }, 400);
    u = { id: newId(), email, name: String(g.given_name || g.name || email.split('@')[0]).slice(0, 40), provider: 'google', google: g.sub, adult: true, terms: new Date().toISOString(), marketing: !!b.marketing, created: new Date().toISOString() };
    await saveUser(KV, u);
  }
  return json({ ok: true, user: publicUser(u) }, 200, { 'Set-Cookie': await makeSession(KV, u.id) });
}
