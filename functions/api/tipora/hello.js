// A app Tipora avisa uma vez ao instalar (?new=1) e uma vez por dia (?day=1), com um id aleatório que não identifica ninguém.
// Guarda só contagens: tp_installs (total), tp_inst_<dia> e tp_dau_<dia> (utilizadores ativos por dia), por língua.
import { JSON_H, kvGet, kvPut } from '../../../lib/cf-shared.js';
export async function onRequestPost(context) {
  const env = context.env, u = new URL(context.request.url), d = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
  const lang = (u.searchParams.get('lang') || 'en').slice(0, 2).replace(/[^a-z]/g, '') || 'en', isNew = u.searchParams.get('new') === '1';
  context.waitUntil((async () => {
    const dau = (await kvGet(env, 'tp_dau_' + d)) || { n: 0 }; dau.n++; dau[lang] = (dau[lang] || 0) + 1; await kvPut(env, 'tp_dau_' + d, dau);
    if (isNew) {
      const t = (await kvGet(env, 'tp_installs')) || { n: 0 }; t.n++; t[lang] = (t[lang] || 0) + 1; await kvPut(env, 'tp_installs', t);
      const di = (await kvGet(env, 'tp_inst_' + d)) || { n: 0 }; di.n++; await kvPut(env, 'tp_inst_' + d, di);
    }
  })());
  return new Response('{"ok":true}', { headers: JSON_H });
}
export const onRequestOptions = () => new Response(null, { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type' } });
