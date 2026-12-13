// Envio de notificações para a app nativa pelo Firebase Cloud Messaging (API HTTP v1).
// Precisa do segredo FCM_SERVICE_ACCOUNT (o JSON da conta de serviço do projeto Firebase), posto pelo Ola na Cloudflare.
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uStr = (s) => b64u(new TextEncoder().encode(s));
export async function accessToken(env, KV) {
  const cached = KV && (await KV.get('fcm:token', 'json'));
  if (cached && cached.exp > Date.now() + 60000) return cached.t;
  const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT);
  const now = Math.floor(Date.now() / 1000);
  const head = b64uStr(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64uStr(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head + '.' + claim));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + head + '.' + claim + '.' + b64u(sig) });
  const j = await r.json();
  if (!j.access_token) throw new Error('FCM: sem token de acesso');
  if (KV) await KV.put('fcm:token', JSON.stringify({ t: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 }), { expirationTtl: 3500 });
  return j.access_token;
}
// Devolve o código HTTP; 404/400 com UNREGISTERED quer dizer que o token já não existe
export async function sendFcm(env, KV, token, msg) {
  if (!env.FCM_SERVICE_ACCOUNT) return 0;
  const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT);
  const at = await accessToken(env, KV);
  const body = { message: { token, notification: { title: msg.title, body: msg.body }, data: { url: msg.url || '/app' },
    android: { priority: 'high', notification: { channel_id: 'jogos', tag: msg.tag || undefined, color: '#C6F432' } },
    apns: { payload: { aps: { sound: 'default', 'thread-id': msg.tag || 'jogos' } } } } };
  const r = await fetch('https://fcm.googleapis.com/v1/projects/' + sa.project_id + '/messages:send', { method: 'POST', headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (r.status === 404) return 404;
  if (r.status === 400) { const t = await r.text(); return /UNREGISTERED|INVALID_ARGUMENT/.test(t) ? 404 : 400; }
  return r.status;
}
// Envia para um tópico (todos os aparelhos inscritos nele, sem guardar tokens). Devolve o código HTTP.
export async function sendTopic(env, KV, topic, msg) {
  if (!env.FCM_SERVICE_ACCOUNT) return 0;
  const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT);
  const at = await accessToken(env, KV);
  const body = { message: { topic, notification: { title: msg.title, body: msg.body }, data: { url: msg.url || '/' },
    android: { priority: 'high', notification: { channel_id: msg.channel || 'tips', tag: msg.tag || undefined, color: msg.color || '#2D5BFF' } },
    apns: { payload: { aps: { sound: 'default', 'thread-id': msg.tag || 'tips' } } } } };
  const r = await fetch('https://fcm.googleapis.com/v1/projects/' + sa.project_id + '/messages:send', { method: 'POST', headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return r.status;
}
