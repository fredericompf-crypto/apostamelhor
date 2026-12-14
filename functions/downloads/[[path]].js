// Conta os downloads dos ficheiros das apps (APK/AAB) e serve o ficheiro normal. Contagem por dia no KV: dl_AAAA-MM-DD = { "tipora.apk": n, ... }
import { kvGet, kvPut } from '../../lib/cf-shared.js';
export async function onRequest(context) {
  const res = await context.env.ASSETS.fetch(context.request);
  try {
    const u = new URL(context.request.url), f = u.pathname.split('/').pop();
    const rg = context.request.headers.get('range') || '';
    // Os gestores de downloads pedem o ficheiro aos bocados (Range): só conta o primeiro pedido
    if (res.ok && context.request.method === 'GET' && (!rg || /^bytes=0-/.test(rg)) && /^(tipora|apostamelhor)(-\d+)?\.(apk|aab)$/.test(f) && !/bot|crawl|spider|preview/i.test(context.request.headers.get('user-agent') || '')) {
      const key = f.replace(/-\d+/, ''), d = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
      context.waitUntil((async () => { const o = (await kvGet(context.env, 'dl_' + d)) || {}; o[key] = (o[key] || 0) + 1; await kvPut(context.env, 'dl_' + d, o);
        const ix = (await kvGet(context.env, 'dl_index')) || []; if (ix.indexOf(d) < 0) { ix.push(d); await kvPut(context.env, 'dl_index', ix); } })());
    }
  } catch (e) {}
  return res;
}
