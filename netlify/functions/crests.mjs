// Emblemas oficiais de todos os clubes das competições do plano grátis da football-data.org.
// Os emblemas quase não mudam: a resposta fica 7 dias em cache na CDN do Netlify.
const API = 'https://api.football-data.org/v4';
const COMPS = ['PPL', 'PL', 'PD', 'SA', 'BL1', 'FL1', 'CL', 'ELC', 'DED'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default async () => {
  const token = process.env.FOOTBALL_DATA_TOKEN;
  const json = { 'Content-Type': 'application/json; charset=utf-8' };
  if (!token) return new Response(JSON.stringify({ ok: false, error: 'FOOTBALL_DATA_TOKEN em falta' }), { headers: { ...json, 'Cache-Control': 'no-store' } });
  const seen = new Set(), teams = [], failed = [];
  for (const c of COMPS) {
    try {
      const r = await fetch(API + '/competitions/' + c + '/teams', { headers: { 'X-Auth-Token': token } });
      if (!r.ok) { failed.push(c + ':' + r.status); continue; }
      const d = await r.json();
      (d.teams || []).forEach((t) => { if (t.crest && !seen.has(t.id)) { seen.add(t.id); teams.push({ name: t.name, shortName: t.shortName, tla: t.tla, crest: t.crest, comp: c }); } });
    } catch (e) { failed.push(c); }
    await wait(250);
  }
  const ok = teams.length > 0;
  // Se alguma competição falhou (limite de pedidos), guarda só 10 minutos para tentar de novo em breve
  const cdn = failed.length ? 'public, s-maxage=600' : 'public, durable, s-maxage=604800, stale-while-revalidate=604800';
  return new Response(JSON.stringify({ ok, updated: new Date().toISOString(), failed, teams }), {
    headers: { ...json, 'Cache-Control': 'public, max-age=3600', 'Netlify-CDN-Cache-Control': cdn }
  });
};

export const config = { path: '/api/crests' };
