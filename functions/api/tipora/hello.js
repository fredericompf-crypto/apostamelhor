// A app Tipora avisa uma vez ao instalar (?new=1) e uma vez por dia (?day=1), com um id aleatório que não identifica ninguém.
// Guarda só contagens: tp_installs (total), tp_inst_<dia> e tp_dau_<dia> (utilizadores ativos por dia), por língua.
import { JSON_H, kvGet, kvPut } from '../../../lib/cf-shared.js';
async function count(context) {
  const env = context.env, u = new URL(context.request.url), d = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
  const lang = (u.searchParams.get('lang') || 'en').slice(0, 2).replace(/[^a-z]/g, '') || 'en', isNew = u.searchParams.get('new') === '1';
  const ev = u.searchParams.get('ev');
  if (ev === 'open' || ev === 'push' || ev === 'review') {
    // Aberturas da app e toques nas notificações, por hora de Lisboa (não conta como utilizador ativo)
    const h = +new Date().toLocaleString('en-GB', { timeZone: 'Europe/Lisbon', hour: '2-digit', hour12: false }) % 24;
    context.waitUntil((async () => { const k = 'tp_' + ev + '_' + d, v = (await kvGet(env, k)) || { n: 0, h: {} }; v.n++; v.h[h] = (v.h[h] || 0) + 1; await kvPut(env, k, v); })());
    return new Response('{"ok":true}', { headers: JSON_H });
  }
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

// Diagnóstico: /api/tipora/hello?test=1 confirma que o servidor consegue gravar (não conta nada)
export async function onRequestGet(context) {
  const u = new URL(context.request.url);
  if (u.searchParams.get('count') === '1') return count(context);
  if (u.searchParams.get('test') !== '1') return new Response('{"ok":false}', { status: 405, headers: JSON_H });
  const v = Date.now(); await kvPut(context.env, 'tp_test', v); const r = await kvGet(context.env, 'tp_test');
  return new Response(JSON.stringify({ ok: r === v, wrote: v, read: r }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
}

export const onRequestPost = (context) => count(context);
