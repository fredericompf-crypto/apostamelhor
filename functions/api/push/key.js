// /api/push/key — chave pública VAPID para o browser criar a subscrição
import { JSON_H } from '../../../lib/cf-shared.js';
import { vapidKeys } from '../../../lib/webpush.js';
export async function onRequestGet({ env }) {
  env.PUSH = env.PUSH || env.DB;
  if (!env.PUSH) return new Response(JSON.stringify({ ok: false, error: 'KV PUSH em falta' }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  const v = await vapidKeys(env.PUSH);
  return new Response(JSON.stringify({ ok: true, key: v.pub }), { headers: { ...JSON_H, 'Cache-Control': 'public, max-age=3600' } });
}
