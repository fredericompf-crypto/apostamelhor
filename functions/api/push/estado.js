// Diagnóstico das notificações da app: diz se a chave do Firebase está posta e funciona (sem mostrar nada secreto)
import { accessToken } from '../../../lib/fcm.js';
export async function onRequestGet({ env }) {
  const out = { chave: !!env.FCM_SERVICE_ACCOUNT, projeto: null, ligacao: false, aparelhos: 0 };
  try {
    if (out.chave) {
      out.projeto = JSON.parse(env.FCM_SERVICE_ACCOUNT).project_id || null;
      out.ligacao = !!(await accessToken(env, null));
    }
  } catch (e) { out.erro = String(e.message || e).slice(0, 80); }
  try { out.aparelhos = (await env.DB.list({ prefix: 'nat:' })).keys.length; } catch (e) {}
  return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}
