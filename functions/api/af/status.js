// /api/af/status — estado da conta API-Football e lista de casas de apostas com odds (para confirmar as portuguesas)
import { afGet, noKey, cachedJSON } from '../../../lib/af.js';
export async function onRequestGet(context) {
  if (!context.env.API_FOOTBALL_KEY) return noKey();
  return cachedJSON(context, '/api/af/status?v=1', 600, async () => {
    const st = await afGet(context.env, '/status');
    const bk = await afGet(context.env, '/odds/bookmakers');
    const s = st.response || {};
    return { ok: true, plan: s.subscription ? s.subscription.plan : '', active: s.subscription ? s.subscription.active : null, requests: s.requests || null, bookmakers: (bk.response || []).map((b) => [b.id, b.name]) };
  });
}
