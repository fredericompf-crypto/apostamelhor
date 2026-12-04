// /api/crests — emblemas de todas as competições do plano grátis (cache de 7 dias)
import { API, JSON_H, cached } from '../../lib/cf-shared.js';
const COMPS = ['PPL', 'PL', 'PD', 'SA', 'BL1', 'FL1', 'CL', 'ELC', 'DED'];

export async function onRequestGet(context) {
  const token = context.env.FOOTBALL_DATA_TOKEN;
  if (!token) return new Response(JSON.stringify({ ok: false, error: 'FOOTBALL_DATA_TOKEN em falta' }), { headers: { ...JSON_H, 'Cache-Control': 'no-store' } });
  return cached(context, 604800, async () => {
    const seen = new Set(), teams = [], failed = [];
    for (const c of COMPS) {
      try {
        const r = await fetch(API + '/competitions/' + c + '/teams', { headers: { 'X-Auth-Token': token } });
        if (!r.ok) { failed.push(c + ':' + r.status); continue; }
        const d = await r.json();
        (d.teams || []).forEach((t) => { if (t.crest && !seen.has(t.id)) { seen.add(t.id); teams.push({ name: t.name, shortName: t.shortName, tla: t.tla, crest: t.crest, comp: c }); } });
      } catch (e) { failed.push(c); }
    }
    // Só fica 7 dias em cache se todas as competições responderam
    return { ok: teams.length > 0 && failed.length === 0, body: { ok: teams.length > 0, updated: new Date().toISOString(), failed, teams } };
  });
}
