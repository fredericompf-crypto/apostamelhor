// Ligas privadas de amigos.
// GET  /api/pl            → ligas do utilizador
// GET  /api/pl?code=AM-X  → classificação da liga (pontos da semana nos prognósticos, XP e banca virtual)
// POST /api/pl {action:'create', name} | {action:'join', code} | {action:'leave', code}
import { json, currentUser, KVof } from '../../lib/auth.js';
import { weekKey } from '../../lib/week.js';
import { fixturesIndex, settle, weekPoints } from '../../lib/contest.js';

const MAX_MEMBERS = 60, MAX_LEAGUES = 8;
const cleanCode = (c) => String(c || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12);
const cleanName = (n) => String(n || '').replace(/[<>]/g, '').trim().slice(0, 40);

async function myLeagues(KV, uid) { return (await KV.get('plu:' + uid, 'json')) || []; }

export async function onRequestGet({ request, env }) {
  const u = await currentUser(request, env);
  if (!u) return json({ ok: false, error: 'Inicia sessão para veres as tuas ligas.' }, 401);
  const KV = KVof(env), url = new URL(request.url), code = cleanCode(url.searchParams.get('code'));
  const mine = await myLeagues(KV, u.id);
  if (!code) {
    const leagues = [];
    for (const c of mine) { const L = await KV.get('pl:' + c, 'json'); if (L) leagues.push({ code: c, name: L.name, n: L.members.length, owner: L.owner === u.id }); }
    return json({ ok: true, leagues });
  }
  const L = await KV.get('pl:' + code, 'json');
  if (!L) return json({ ok: false, error: 'Liga não encontrada.' }, 404);
  const member = L.members.indexOf(u.id) >= 0;
  const wk = weekKey(), idx = await fixturesIndex(env), rows = [];
  for (const uid of L.members) {
    const lb = (await KV.get('lb:' + uid, 'json')) || {};
    const pk = await KV.get('picks:' + uid, 'json');
    let w = { pts: 0, n: 0, hits: 0 };
    if (pk) { settle(pk, idx); w = weekPoints(pk, wk); }
    const user = lb.name ? null : await KV.get('user:' + uid, 'json');
    rows.push({ me: uid === u.id, name: lb.name || (user && user.name) || 'Apostador', week: w.pts, hits: w.hits, n: w.n, xp: lb.xp || 0, streak: lb.streak || 0, bank: lb.bank == null ? null : lb.bank });
  }
  rows.sort((a, b) => b.week - a.week || b.xp - a.xp);
  return json({ ok: true, code, name: L.name, owner: L.owner === u.id, member, wk, rows });
}

export async function onRequestPost({ request, env }) {
  const u = await currentUser(request, env);
  if (!u) return json({ ok: false, error: 'Cria conta ou inicia sessão para usar ligas privadas.' }, 401);
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false, error: 'Pedido inválido.' }, 400); }
  const KV = KVof(env), mine = await myLeagues(KV, u.id);
  if (b.action === 'create') {
    if (mine.length >= MAX_LEAGUES) return json({ ok: false, error: 'Já estás em ' + MAX_LEAGUES + ' ligas, o máximo.' }, 400);
    const name = cleanName(b.name) || 'Liga de ' + u.name;
    let code = '';
    for (let i = 0; i < 6; i++) { const c = 'AM-' + Math.random().toString(36).slice(2, 7).toUpperCase(); if (!(await KV.get('pl:' + c))) { code = c; break; } }
    if (!code) return json({ ok: false, error: 'Tenta outra vez.' }, 500);
    await KV.put('pl:' + code, JSON.stringify({ code, name, owner: u.id, members: [u.id], created: Date.now() }));
    mine.push(code); await KV.put('plu:' + u.id, JSON.stringify(mine));
    return json({ ok: true, code, name });
  }
  const code = cleanCode(b.code);
  const L = code && (await KV.get('pl:' + code, 'json'));
  if (!L) return json({ ok: false, error: 'Não encontrámos nenhuma liga com o código ' + (code || '…') + '.' }, 404);
  if (b.action === 'join') {
    if (L.members.indexOf(u.id) < 0) {
      if (L.members.length >= MAX_MEMBERS) return json({ ok: false, error: 'Esta liga está cheia.' }, 400);
      if (mine.length >= MAX_LEAGUES) return json({ ok: false, error: 'Já estás em ' + MAX_LEAGUES + ' ligas, o máximo.' }, 400);
      L.members.push(u.id); await KV.put('pl:' + code, JSON.stringify(L));
    }
    if (mine.indexOf(code) < 0) { mine.push(code); await KV.put('plu:' + u.id, JSON.stringify(mine)); }
    return json({ ok: true, code, name: L.name });
  }
  if (b.action === 'leave') {
    L.members = L.members.filter((x) => x !== u.id);
    if (L.members.length) { if (L.owner === u.id) L.owner = L.members[0]; await KV.put('pl:' + code, JSON.stringify(L)); } else await KV.delete('pl:' + code);
    await KV.put('plu:' + u.id, JSON.stringify(mine.filter((c) => c !== code)));
    return json({ ok: true });
  }
  return json({ ok: false, error: 'Ação desconhecida.' }, 400);
}
