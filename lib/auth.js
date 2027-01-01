// Contas de utilizador (registo com email ou com Google), guardadas no KV "DB" (ou "PUSH", se só existir esse).
// Sessão: cookie am_s assinado com HMAC; a chave de assinatura é criada na primeira utilização e fica no KV.
import { JSON_H } from './cf-shared.js';
const enc = new TextEncoder();
export const KVof = (env) => env.DB || env.PUSH || null;
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
export const json = (body, status, extraHeaders) => new Response(JSON.stringify(body), { status: status || 200, headers: { ...JSON_H, 'Cache-Control': 'no-store', ...(extraHeaders || {}) } });

async function secret(KV) {
  let s = await KV.get('auth:secret');
  if (!s) { s = b64u(crypto.getRandomValues(new Uint8Array(32))); await KV.put('auth:secret', s); }
  return crypto.subtle.importKey('raw', enc.encode(s), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
export async function makeSession(KV, uid) {
  const exp = Math.floor(Date.now() / 1000) + 90 * 86400, msg = uid + '.' + exp;
  const sig = b64u(await crypto.subtle.sign('HMAC', await secret(KV), enc.encode(msg)));
  return 'am_s=' + msg + '.' + sig + '; Path=/; Max-Age=' + 90 * 86400 + '; HttpOnly; Secure; SameSite=Lax';
}
export const clearSession = () => 'am_s=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax';
export async function currentUser(request, env) {
  const KV = KVof(env); if (!KV) return null;
  const m = /(?:^|;\s*)am_s=([^;]+)/.exec(request.headers.get('Cookie') || '');
  if (!m) return null;
  const [uid, exp, sig] = m[1].split('.');
  if (!uid || !exp || !sig || parseInt(exp, 10) < Date.now() / 1000) return null;
  const ok = await crypto.subtle.verify('HMAC', await secret(KV), unb64u(sig), enc.encode(uid + '.' + exp));
  if (!ok) return null;
  return KV.get('user:' + uid, 'json');
}
export async function hashPass(pass, saltB64) {
  const salt = saltB64 ? unb64u(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256);
  return { salt: b64u(salt), hash: b64u(bits) };
}
export const normEmail = (e) => String(e || '').trim().toLowerCase();
export const validEmail = (e) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(e);
export const newId = () => b64u(crypto.getRandomValues(new Uint8Array(12)));
export const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, provider: u.provider, marketing: !!u.marketing, created: u.created });
// Limita tentativas (por exemplo, 10 por 15 minutos para o mesmo email ou IP)
export async function tooMany(KV, key, max, ttl) {
  // Limite de tentativas na cache do Cloudflare (não gasta escritas no KV); se falhar, deixa passar
  try {
    const req = new Request('https://apostamelhor.pt/__rl/' + encodeURIComponent(key)), cache = caches.default;
    const hit = await cache.match(req), n = (hit ? parseInt(await hit.text(), 10) || 0 : 0) + 1;
    await cache.put(req, new Response(String(n), { headers: { 'Cache-Control': 'max-age=' + (ttl || 900) } }));
    return n > (max || 10);
  } catch (e) { return false; }
}
export async function saveUser(KV, u) { await KV.put('user:' + u.id, JSON.stringify(u)); await KV.put('email:' + u.email, u.id); }
// ID público do cliente OAuth "Web" do projeto Firebase apostamelhor (não é segredo: aparece no botão do Google)
export const GOOGLE_WEB_CLIENT = '969831479781-66bglpooul2ued4d56vgf9nk6mu5nirt.apps.googleusercontent.com';
export const googleClient = (env) => env.GOOGLE_CLIENT_ID || GOOGLE_WEB_CLIENT;

// País (da Cloudflare) e origem do registo (enviada pelo site: utm, referência, página de entrada, app)
export function signupOrigin(request, b) {
  const s = (b && typeof b.src === 'object' && b.src) || {};
  const cut = (v, n) => String(v || '').replace(/[^\w .:/?=&%-]/g, '').slice(0, n);
  return {
    country: (request.cf && request.cf.country) || request.headers.get('CF-IPCountry') || '',
    src: { s: cut(s.s, 60), m: cut(s.m, 60), c: cut(s.c, 80), r: cut(s.r, 80), l: cut(s.l, 120), app: !!s.app }
  };
}
