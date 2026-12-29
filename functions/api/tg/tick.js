// /api/tg/tick — chamado de 5 em 5 minutos. Publica nos canais de Telegram da Tipora:
//  1) as apostas do dia, quando há pelo menos 8 ou já passa das 10h de Lisboa (e depois as que forem acrescentadas);
//  2) os resultados do dia, quando todas as apostas estão acertadas;
//  3) no dia 1 de cada mês (a partir das 9h), o lucro do mês que fechou;
//  4) aos domingos (a partir das 17h), notificação na app Tipora com o sábado e o mês até ontem.
// Cada publicação fica marcada no KV, por isso chamar várias vezes nunca repete mensagens.
import { JSON_H, kvGet, kvPut } from '../../../lib/cf-shared.js';
import { settleDay } from '../../../lib/tips.js';
import { sendTopic } from '../../../lib/fcm.js';
import { notifyTips } from '../tips/day.js';
import { postAll, postVideo, msgTips, msgResults, msgMonth, channels, langOf, welcomeAll } from '../../../lib/tg.js';
import { amTips, amResults, amMonth, amSnow, amEscola } from '../../../lib/tg-am.js';
const SINCE = '2026-12-08';
const lisbon = (t) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' });
const hourLx = () => +new Date().toLocaleTimeString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Europe/Lisbon' }).slice(0, 2);
const out = (o) => new Response(JSON.stringify(o), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
export async function onRequestGet(context) {
  const env = context.env;
  if (!env.TELEGRAM_BOT_TOKEN) return out({ ok: false, error: 'TELEGRAM_BOT_TOKEN em falta' });
  const u = new URL(context.request.url);
  if (u.searchParams.has('canais')) {
    const me = await (await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/getMe')).json().catch(() => ({}));
    const wh = await (await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/getWebhookInfo')).json().catch(() => ({}));
    let ch = await channels(env);
    // ?add=@canal1,@canal2 — junta canais públicos onde o bot já é administrador (a língua sai do nome do canal)
    const add = (u.searchParams.get('add') || '').split(',').map((x) => x.trim()).filter((x) => /^@[A-Za-z0-9_]{4,40}$/.test(x)).slice(0, 10), res = {};
    if (add.length && me.ok) {
      for (const c of add) {
        const g = await (await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/getChat?chat_id=' + encodeURIComponent(c))).json().catch(() => ({}));
        if (!g.ok) { res[c] = 'não existe'; continue; }
        const m = await (await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/getChatMember?chat_id=' + g.result.id + '&user_id=' + me.result.id)).json().catch(() => ({}));
        if (!m.ok || m.result.status !== 'administrator' || m.result.can_post_messages === false) { res[c] = 'o bot não é administrador'; continue; }
        ch[String(g.result.id)] = { lang: langOf(g.result.title), title: g.result.title || c, user: g.result.username || '' }; res[c] = 'ok';
      }
      await kvPut(env, 'tg_channels', ch);
    }
    return out({ ok: true, add: res, bot: me.ok ? '@' + me.result.username : 'código inválido (' + (me.description || '?') + ')', pendentes: wh.result ? wh.result.pending_update_count : null, canais: Object.values(ch) });
  }
  const lockKey = new Request('https://apostamelhor.pt/__tg_lock'), cache = caches.default;
  if (await cache.match(lockKey)) return out({ ok: true, skipped: true });
  await cache.put(lockKey, new Response('1', { headers: { 'Cache-Control': 'max-age=50' } }));
  // Boas-vindas fixadas (só nos canais que ainda não as têm)
  try { const w = await welcomeAll(env); if (w) { /* publicado */ } } catch (e) {}
  const done = [], now = Date.now(), today = lisbon(now), yest = lisbon(now - 86400e3);
  // Anúncio único: a Tipora está na Google Play (quem instalou o APK do site deve passar para a versão da loja)
  if (!(await kvGet(env, 'tp_store_ann'))) {
    await kvPut(env, 'tp_store_ann', now);
    const A = {
      en: ['🎉 <b>Tipora is now on Google Play!</b>\n\nInstalled the app from our website? Uninstall it and install it from Google Play to get automatic updates.\n\nNew here? Get the free app below 👇', 'Tipora is now on Google Play', 'Installed it from our website? Reinstall from Google Play to get updates.'],
      es: ['🎉 <b>¡Tipora ya está en Google Play!</b>\n\n¿Instalaste la app desde nuestra web? Desinstálala e instálala desde Google Play para recibir actualizaciones automáticas.\n\n¿Eres nuevo? Descarga la app gratis aquí abajo 👇', 'Tipora ya está en Google Play', '¿La instalaste desde la web? Reinstálala desde Google Play para recibir actualizaciones.'],
      it: ['🎉 <b>Tipora è ora su Google Play!</b>\n\nHai installato l\'app dal nostro sito? Disinstallala e installala da Google Play per ricevere gli aggiornamenti automatici.\n\nSei nuovo? Scarica l\'app gratis qui sotto 👇', 'Tipora è ora su Google Play', 'L\'hai installata dal sito? Reinstallala da Google Play per ricevere gli aggiornamenti.'],
      de: ['🎉 <b>Tipora ist jetzt bei Google Play!</b>\n\nDu hast die App von unserer Website installiert? Deinstalliere sie und installiere sie über Google Play, um automatische Updates zu bekommen.\n\nNeu hier? Hol dir die Gratis-App unten 👇', 'Tipora ist jetzt bei Google Play', 'Von der Website installiert? Über Google Play neu installieren, um Updates zu bekommen.'],
      pt: ['🎉 <b>A Tipora já está na Google Play!</b>\n\nInstalaste a app pelo nosso site? Desinstala-a e instala-a pela Google Play para receberes as atualizações automaticamente.\n\nÉs novo? Descarrega a app grátis aqui em baixo 👇', 'A Tipora já está na Google Play', 'Instalaste pelo site? Reinstala pela Google Play para receberes as atualizações.']
    };
    try { const n = await postAll(env, (l) => (A[l] || A.en)[0], ''); done.push('loja:tg→' + n); } catch (e) {}
    for (const l of Object.keys(A)) { try { await sendTopic(env, env.DB, 'tips_' + l, { title: A[l][1], body: A[l][2], tag: 'store' }); } catch (e) {} }
  }
  // Vídeo único (pedido pelo Ola, 22 dez): bola de neve completa, no canal Tipora em inglês
  if (!(await kvGet(env, 'tg_vid_snow_2212'))) {
    await kvPut(env, 'tg_vid_snow_2212', now);
    try { const n = await postVideo(env, 'en', 'https://apostamelhor.pt/downloads/store/tipora-snowball-2026-12-21.mp4', "❄️ Snowball banked: 10 units → 168.1 units in 5 days ✅\n\n4 wins in a row, every return rolled into the next bet:\n1️⃣ Panathinaikos v Brighton, Under 2.5 @2.05 → 20.5u\n2️⃣ Konyaspor v Eyüpspor, Under 2.5 @2.05 → 42.03u\n3️⃣ Freiburg v Stuttgart, Freiburg win @2.00 → 84.05u\n4️⃣ Trabzonspor v Kocaelispor, BTTS: no @2.00 → 168.1u\n\nThe next snowball has already started. Follow it free in the Tipora app 📲\nhttps://play.google.com/store/apps/details?id=app.tipora.tips\n\n18+ | Tips are opinions, not guarantees. Past results do not guarantee future results. BeGambleAware.org"); done.push('video-snow:' + n); } catch (e) { done.push('video-snow:erro ' + e.message); }
  }
  // Todos os domingos, a partir das 17h de Lisboa (pedido pelo Ola): notificação na app Tipora com o sábado e o mês até ontem
  const wd = new Date().toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'Europe/Lisbon' });
  if (wd === 'Sun' && hourLx() >= 17 && !(await kvGet(env, 'tp_sunday_' + today))) {
    try {
      const sum = (picks) => { let n = 0, w = 0, pr = 0; for (const p of picks || []) { if (p.res !== 'W' && p.res !== 'L') continue; n++; if (p.res === 'W') { w++; pr += 10 * p.odd - 10; } else pr -= 10; } return { n, w, pr: Math.round(pr * 10) / 10 }; };
      let yd = await kvGet(env, 'tips_' + yest); if (yd && yd.picks) yd = await settleDay(context, yest, yd);
      const Y = sum(yd && yd.picks), mo = yest.slice(0, 7);
      const idx = ((await kvGet(env, 'tips_index')) || []).filter((d) => d >= SINCE && d.slice(0, 7) === mo && d <= yest);
      let M = { n: 0, w: 0, pr: 0 };
      for (const d of idx) { const dd = d === yest ? yd : await kvGet(env, 'tips_' + d); const r = sum(dd && dd.picks); M = { n: M.n + r.n, w: M.w + r.w, pr: M.pr + r.pr }; }
      M.pr = Math.round(M.pr * 10) / 10; const roi = M.n ? Math.round(M.pr / (10 * M.n) * 1000) / 10 : 0;
      if (Y.n || M.n) {
        const sg = (x) => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(1).replace(/\.0$/, '') + 'u';
        const mn = (l) => new Date(yest + 'T12:00:00Z').toLocaleDateString(l === 'en' ? 'en-GB' : l, { month: 'long' });
        const ok = (x) => (x > 0 ? ' ✅' : '');
        const T = {
          en: ['Saturday: ' + sg(Y.pr) + ok(Y.pr), Y.w + ' of ' + Y.n + ' tips won. ' + mn('en') + ' so far: ' + sg(M.pr) + ', ROI ' + (roi >= 0 ? '+' : '') + roi + '% from ' + M.n + ' tips.'],
          es: ['Sábado: ' + sg(Y.pr) + ok(Y.pr), Y.w + ' de ' + Y.n + ' pronósticos acertados. En ' + mn('es') + ': ' + sg(M.pr) + ', ROI ' + (roi >= 0 ? '+' : '') + roi + '% en ' + M.n + ' pronósticos.'],
          it: ['Sabato: ' + sg(Y.pr) + ok(Y.pr), Y.w + ' su ' + Y.n + ' pronostici vinti. A ' + mn('it') + ': ' + sg(M.pr) + ', ROI ' + (roi >= 0 ? '+' : '') + roi + '% su ' + M.n + ' pronostici.'],
          de: ['Samstag: ' + sg(Y.pr) + ok(Y.pr), Y.w + ' von ' + Y.n + ' Tipps gewonnen. Im ' + mn('de') + ' bisher: ' + sg(M.pr) + ', ROI ' + (roi >= 0 ? '+' : '') + roi + '% aus ' + M.n + ' Tipps.'],
          pt: ['Sábado: ' + sg(Y.pr) + ok(Y.pr), Y.w + ' de ' + Y.n + ' dicas ganhas. Em ' + mn('pt') + ': ' + sg(M.pr) + ', ROI ' + (roi >= 0 ? '+' : '') + roi + '% em ' + M.n + ' dicas.']
        };
        await kvPut(env, 'tp_sunday_' + today, now);
        let ok2 = 0; for (const l of Object.keys(T)) { try { await sendTopic(env, env.DB, 'tips_' + l, { title: T[l][0], body: T[l][1], tag: 'tips-week' }); ok2++; } catch (e) {} }
        done.push('domingo:' + ok2 + ' ' + JSON.stringify({ Y, M, roi }));
      }
    } catch (e) { done.push('domingo:erro ' + e.message); }
  }
  // Pedido do Ola (29 dez 07h21): retirar o jogo Benfica – Sporting das apostas de hoje (não volta a entrar)
  if (today === '2026-12-29' && !(await kvGet(env, 'tp_rm_benf_29d'))) {
    await kvPut(env, 'tp_rm_benf_29d', now);
    const dd = await kvGet(env, 'tips_' + today);
    const i = dd && dd.picks ? dd.picks.findIndex((x) => /Benfica/.test(x.game) && /Sporting/.test(x.game)) : -1;
    if (i >= 0 && Date.parse(dd.picks[i].utc) > now) {
      const p = dd.picks[i]; dd.blocked = (dd.blocked || []).concat([(p.src || 'fd') + p.id]); dd.picks.splice(i, 1);
      await kvPut(env, 'tips_' + today, dd);
      const M = { en: '🔁 <b>Tip removed</b>\n\nWe have taken Benfica v Sporting CP off today\'s tips. No bet on that game.',
        es: '🔁 <b>Pronóstico retirado</b>\n\nHemos quitado el Benfica – Sporting CP de los pronósticos de hoy. Sin apuesta en ese partido.',
        it: '🔁 <b>Pronostico ritirato</b>\n\nAbbiamo tolto Benfica – Sporting CP dai pronostici di oggi. Nessuna giocata su quella partita.',
        de: '🔁 <b>Tipp gestrichen</b>\n\nBenfica – Sporting CP ist aus den heutigen Tipps entfernt. Keine Wette auf dieses Spiel.',
        pt: '🔁 <b>Dica retirada</b>\n\nTirámos o Benfica – Sporting das apostas de hoje. Não há aposta nesse jogo.' };
      let n = 0; try { n += await postAll(env, (l) => M[l] || M.en, 'tp', hourLx() < 7); } catch (e) {}
      try { n += await postAll(env, () => M.pt, 'am', hourLx() < 7); } catch (e) {}
      done.push('rm-benf:' + n);
    } else done.push('rm-benf:sem jogo');
  }
  // Troca pedida pelo Ola (29 dez 07h17): Benfica – Sporting passa de "Empate ou Sporting" para "Vitória Benfica" @1.65 (Betano)
  if (today === '2026-12-29' && !(await kvGet(env, 'tp_fix_benf_29d'))) {
    const dd = await kvGet(env, 'tips_' + today);
    const p = dd && dd.picks && dd.picks.find((x) => /Benfica/.test(x.game) && /Sporting/.test(x.game));
    if (p && Date.parse(p.utc) > now + 10 * 60e3) {
      p.prev = { sel: p.sel, label: p.label, odd: p.odd }; p.sel = '1'; p.label = 'Vitória Benfica'; p.odd = 1.65; p.changed = new Date().toISOString();
      await kvPut(env, 'tips_' + today, dd); await kvPut(env, 'tp_fix_benf_29d', now);
      const M = { en: '🔁 <b>Tip update</b>\n\nBenfica v Sporting CP (20:45 UK): our tip is now <b>Benfica win @1.65</b> (was Draw or Sporting).',
        es: '🔁 <b>Cambio de pronóstico</b>\n\nBenfica – Sporting CP (21:45): ahora <b>victoria del Benfica @1.65</b> (antes: empate o Sporting).',
        it: '🔁 <b>Pronostico aggiornato</b>\n\nBenfica – Sporting CP (21:45): ora <b>vittoria Benfica @1.65</b> (prima: X2).',
        de: '🔁 <b>Tipp geändert</b>\n\nBenfica – Sporting CP (21:45): jetzt <b>Sieg Benfica @1.65</b> (vorher: X2).',
        pt: '🔁 <b>Dica alterada</b>\n\nBenfica – Sporting (20h45): agora <b>vitória do Benfica @1.65</b> (antes: empate ou Sporting).' };
      let n = 0; try { n += await postAll(env, (l) => M[l] || M.en, 'tp', hourLx() < 7); } catch (e) {}
      try { n += await postAll(env, () => M.pt, 'am', hourLx() < 7); } catch (e) {}
      done.push('fix-benf:' + n);
    } else { await kvPut(env, 'tp_fix_benf_29d', now); done.push('fix-benf:sem jogo'); }
  }
  // Notificação única (pedido pelo Ola, 28 dez 10h): a primeira do dia já ganhou, faltam 3
  if (today === '2026-12-28' && !(await kvGet(env, 'tp_win1_28d'))) {
    await kvPut(env, 'tp_win1_28d', now);
    const T = {
      en: ['First tip of the day: WON ✅', 'Sydney – Macarthur Under 2.5 @2.10 landed (1–1). 3 more tips still to come today.'],
      es: ['Primer pronóstico del día: ¡ACERTADO! ✅', 'Sydney – Macarthur menos de 2,5 @2.10 (1–1). Quedan 3 pronósticos más hoy.'],
      it: ['Primo pronostico del giorno: VINTO ✅', 'Sydney – Macarthur Under 2,5 @2.10 (1–1). Altri 3 pronostici in arrivo oggi.'],
      de: ['Erster Tipp des Tages: GEWONNEN ✅', 'Sydney – Macarthur unter 2,5 @2.10 (1–1). Heute folgen noch 3 Tipps.'],
      pt: ['Primeira dica do dia: GANHA ✅', 'Sydney – Macarthur menos de 2,5 golos @2.10 (1–1). Ainda faltam 3 dicas para hoje.']
    };
    let k = 0; for (const l of Object.keys(T)) { try { await sendTopic(env, env.DB, 'tips_' + l, { title: T[l][0], body: T[l][1], tag: 'tips-win1' }); k++; } catch (e) {} }
    done.push('win1_28:' + k);
  }
  // Notificação única (pedido pelo Ola, 27 dez à noite): resultados de hoje, para trazer de volta quem não abriu
  if (today === '2026-12-27' && !(await kvGet(env, 'tp_remind_27d'))) {
    try {
      let td = await kvGet(env, 'tips_' + today); if (td && td.picks) td = await settleDay(context, today, td);
      let n = 0, w = 0, pr = 0, open = 0;
      for (const p of (td && td.picks) || []) { if (p.res === 'W') { n++; w++; pr += 10 * p.odd - 10; } else if (p.res === 'L') { n++; pr -= 10; } else if (p.res !== 'V') open++; }
      pr = Math.round(pr * 10) / 10;
      await kvPut(env, 'tp_remind_27d', now);
      if (n) {
        const sg = (pr >= 0 ? '+' : '−') + Math.abs(pr).toFixed(1).replace(/\.0$/, '') + 'u' + (pr > 0 ? ' ✅' : '');
        const T = {
          en: ['Sunday: ' + sg, w + ' of ' + n + ' tips won today' + (open ? ', ' + open + ' still playing' : '') + '. Tap to see every result.'],
          es: ['Domingo: ' + sg, w + ' de ' + n + ' pronósticos acertados hoy' + (open ? ', ' + open + ' aún en juego' : '') + '. Toca para ver todos los resultados.'],
          it: ['Domenica: ' + sg, w + ' su ' + n + ' pronostici vinti oggi' + (open ? ', ' + open + ' ancora in corso' : '') + '. Tocca per vedere tutti i risultati.'],
          de: ['Sonntag: ' + sg, w + ' von ' + n + ' Tipps heute gewonnen' + (open ? ', ' + open + ' laufen noch' : '') + '. Tippe, um alle Ergebnisse zu sehen.'],
          pt: ['Domingo: ' + sg, w + ' de ' + n + ' dicas ganhas hoje' + (open ? ', ' + open + ' ainda a decorrer' : '') + '. Toca para ver todos os resultados.']
        };
        let k = 0; for (const l of Object.keys(T)) { try { await sendTopic(env, env.DB, 'tips_' + l, { title: T[l][0], body: T[l][1], tag: 'tips-res' }); k++; } catch (e) {} }
        done.push('lembrete27:' + k + ' ' + JSON.stringify({ n, w, pr, open }));
      } else done.push('lembrete27:sem resultados');
    } catch (e) { done.push('lembrete27:erro ' + e.message); }
  }
  // Dois tipos de canal: Tipora (5 línguas) e apostamelhor ('am'). Cada um com as suas marcas no KV.
  const KINDS = [
    { k: '', pre: 'tg_', tips: (l, d, p) => msgTips(l, d, p), res: (l, d, p) => msgResults(l, d, p), month: (l, m, days) => msgMonth(l, m, days) },
    { k: 'am', pre: 'tg_am_', tips: (l, d, p) => amTips(d, p), res: (l, d, p) => amResults(d, p), month: (l, m, days) => amMonth(m, days) }
  ];
  const day = await kvGet(env, 'tips_' + today);
  // Apostas publicadas de madrugada: o aviso na app Tipora sai às 8h, com a lista que houver nessa altura
  if (day && day.quiet && !day.notified && hourLx() >= 8) {
    day.notified = true; await kvPut(env, 'tips_' + today, day);
    const left = day.picks.filter((p) => Date.parse(p.utc) > now);
    if (left.length) { try { await notifyTips(env, left); done.push('aviso8h:' + left.length); } catch (e) {} }
  }
  for (const K of KINDS) {
    // 1) Apostas do dia
    if (day && day.picks && day.picks.length) {
      const sent = (await kvGet(env, K.pre + 'tips_' + today)) || [];
      const fresh = day.picks.filter((p) => sent.indexOf(p.src + p.id) < 0 && Date.parse(p.utc) > now + 10 * 60e3);
      if (fresh.length && (sent.length || day.quiet || day.picks.length >= 8 || hourLx() >= 10)) {
        const n = await postAll(env, (l) => K.tips(l, today, fresh), K.k, hourLx() < 7); // de madrugada: sem som
        if (n) { await kvPut(env, K.pre + 'tips_' + today, sent.concat(fresh.map((p) => p.src + p.id))); done.push(K.k + 'tips:' + fresh.length + '→' + n); }
      }
    }
    // 2) Resultados (ontem e hoje), quando já não há nada por acertar
    for (const d of [yest, today]) {
      if (await kvGet(env, K.pre + 'res_' + d)) continue;
      let dd = await kvGet(env, 'tips_' + d); if (!dd || !dd.picks || !dd.picks.length) continue;
      if (!(await kvGet(env, K.pre + 'tips_' + d))) continue; // só fecha dias que foram publicados
      dd = await settleDay(context, d, dd);
      if (dd.picks.some((p) => !p.res)) continue;
      const n = await postAll(env, (l) => K.res(l, d, dd.picks), K.k);
      if (n) { await kvPut(env, K.pre + 'res_' + d, 1); done.push(K.k + 'res:' + d); }
    }
    // 3) Mês fechado
    if (today.slice(8) === '01' && hourLx() >= 9) {
      const pm = lisbon(now - 2 * 86400e3).slice(0, 7);
      if (!(await kvGet(env, K.pre + 'month_' + pm))) {
        const idx = ((await kvGet(env, 'tips_index')) || []).filter((d) => d >= SINCE && d.slice(0, 7) === pm), days = [];
        for (const d of idx) { const dd = await kvGet(env, 'tips_' + d); if (dd && dd.picks) days.push({ d, picks: dd.picks }); }
        if (days.length) { const n = await postAll(env, (l) => K.month(l, pm, days), K.k); if (n) { await kvPut(env, K.pre + 'month_' + pm, 1); done.push(K.k + 'month:' + pm); } }
      }
    }
  }
  // Só no canal apostamelhor: bola de neve (quando a aposta do dia fica fixada) e dica da Escola (a partir das 16h)
  if (!(await kvGet(env, 'tg_am_snow_' + today))) {
    try { const sn = await (await fetch(new URL('/api/snow', context.request.url))).json(); let txt = sn && sn.pick && sn.pick.d === today && Date.parse(sn.pick.utc) > now + 10 * 60e3 ? amSnow(sn) : null;
      if (txt && (await kvGet(env, 'tg_am_snow_fix_' + today))) txt = '🔁 <b>Atualização:</b> trocámos a aposta de hoje da bola de neve por uma mais segura.\n\n' + txt;
      if (txt) { const n = await postAll(env, () => txt, 'am', hourLx() < 7); if (n) { await kvPut(env, 'tg_am_snow_' + today, 1); done.push('am-snow'); } } } catch (e) {}
  }
  const skip = await kvGet(env, 'tg_am_snow_skip_' + today);
  if (skip && skip !== 1) {
    const n = await postAll(env, () => '🔁 <b>Bola de neve: hoje sem aposta</b>\n\nRetirámos ' + String(skip).replace(/</g, '&lt;') + '. Hoje não há nenhum jogo com odd entre 2,00 e 2,40 em que o nosso modelo e as casas estejam de acordo. A bola fica no mesmo degrau e segue amanhã.\n\n<i>18+ · Joga com responsabilidade · Linha 1414</i>', 'am');
    if (n) { await kvPut(env, 'tg_am_snow_skip_' + today, 1); done.push('am-snow-skip'); }
  }
  if (hourLx() >= 16 && !(await kvGet(env, 'tg_am_esc_' + today))) {
    const k = Math.floor(Date.parse(today + 'T12:00:00Z') / 86400e3);
    const n = await postAll(env, () => amEscola(k), 'am'); if (n) { await kvPut(env, 'tg_am_esc_' + today, 1); done.push('am-escola'); }
  }
  return out({ ok: true, done });
}
