// /.well-known/assetlinks.json — prova ao Android que a app pt.apostamelhor.app pertence a este site (ecrã inteiro sem barra do browser)
import links from '../../mobile/assetlinks.json';
export function onRequestGet() { return new Response(JSON.stringify(links), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' } }); }
