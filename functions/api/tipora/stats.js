// /api/tipora/stats — números da Tipora: downloads do APK por dia, instalações, ativos por dia e seguidores dos canais de Telegram
import { JSON_H, kvGet } from '../../../lib/cf-shared.js';
import { channels } from '../../../lib/tg.js';
export async function onRequestGet(context) {
  const env = context.env, ix = ((await kvGet(env, 'dl_index')) || []).slice(-30), dl = {};
  for (const d of ix) dl[d] = await kvGet(env, 'dl_' + d);
  const days = [], now = Date.now();
  for (let i = 0; i < 14; i++) { const d = new Date(now - i * 86400e3).toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' }); const a = await kvGet(env, 'tp_dau_' + d), n = await kvGet(env, 'tp_inst_' + d), ab = await kvGet(env, 'tp_open_' + d), ps = await kvGet(env, 'tp_push_' + d); if (a || n || ab || ps) days.push({ d, ativos: a, novos: n, aberturas: ab, toquesNotificacao: ps }); }
  const amDays = [];
  for (let i = 0; i < 14; i++) { const d = new Date(now - i * 86400e3).toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' }); const a = await kvGet(env, 'am_dau_' + d), n = await kvGet(env, 'am_inst_' + d), ab = await kvGet(env, 'am_open_' + d); if (a || n || ab) amDays.push({ d, ativos: a, novos: n, aberturas: ab }); }
  const tg = [];
  if (env.TELEGRAM_BOT_TOKEN) { const ch = await channels(env); for (const id in ch) { try { const r = await (await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/getChatMemberCount?chat_id=' + id)).json(); tg.push({ canal: ch[id].title, lingua: ch[id].lang, seguidores: r.ok ? r.result : null }); } catch (e) {} } }
  return new Response(JSON.stringify({ ok: true, instalacoes: await kvGet(env, 'tp_installs'), dias: days, downloads: dl, ultimos_downloads: await kvGet(env, 'dl_ua'), telegram: tg, apostamelhor_app: { instalacoes: await kvGet(env, 'am_installs'), dias: amDays } }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
}
