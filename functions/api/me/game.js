// PUT /api/me/game — guarda o jogo do utilizador (XP, nível, sequência, prognósticos) e atualiza o ranking
import { json, currentUser, KVof } from '../../../lib/auth.js';
import { weekKey } from '../../../lib/week.js';
export async function onRequestPut({ request, env }) {
  const u = await currentUser(request, env);
  if (!u) return json({ ok: false, error: 'Inicia sessão.' }, 401);
  const txt = await request.text();
  if (txt.length > 30000) return json({ ok: false, error: 'Demasiado grande.' }, 413);
  let g; try { g = JSON.parse(txt); } catch (e) { return json({ ok: false, error: 'Pedido inválido.' }, 400); }
  const KV = KVof(env);
  await KV.put('game:' + u.id, txt);
  const xp = Math.max(0, Math.min(1e6, parseInt(g.xp, 10) || 0));
  // Pontos da semana = XP ganho desde segunda-feira (com limite, para travar valores impossíveis)
  const prev = (await KV.get('lb:' + u.id, 'json')) || null, wk = weekKey();
  const ws = prev && prev.wk === wk ? prev.ws : prev ? prev.xp : xp;
  const week = Math.max(0, Math.min(3000, xp - ws));
  await KV.put('lb:' + u.id, JSON.stringify({ name: u.name, xp, streak: parseInt(g.streak, 10) || 0, best: parseInt(g.best, 10) || 0, picks: Object.keys(g.picks || {}).length, bank: g.bank && isFinite(+g.bank.bal) ? Math.max(0, Math.min(1e6, Math.round(+g.bank.bal))) : null, nb: g.bank && g.bank.bets ? Math.min(9999, g.bank.bets.filter((x) => x.st).length) : 0, t: Date.now(), wk, ws, week }));
  return json({ ok: true });
}
