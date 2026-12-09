// Sitemap das páginas de prognóstico (jogos de hoje e dos próximos 3 dias, mais o índice)
import { gamesOfDay, slugOf } from '../lib/prog.js';
export async function onRequestGet(context) {
  const urls = ['https://apostamelhor.pt/prognosticos/'], seen = {};
  for (let i = -1; i < 4; i++) {
    const d = new Date(Date.now() + i * 864e5).toISOString().slice(0, 10);
    (await gamesOfDay(context.env, d)).forEach((g) => { if (!seen[g.id]) { seen[g.id] = 1; urls.push('https://apostamelhor.pt/prognosticos/' + slugOf(g) + '/'); } });
  }
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map((u) => '<url><loc>' + u + '</loc><changefreq>hourly</changefreq></url>').join('\n') + '\n</urlset>';
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=1800' } });
}
