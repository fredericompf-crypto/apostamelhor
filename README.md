# apostamelhor.pt

Site público do apostamelhor.pt, publicado no Netlify a partir deste repositório.

- `*.html` — páginas do site (exportadas do protótipo em Claude Design).
- `netlify/functions/fd.mjs` — devolve em `/api/fd` a classificação, os jogos e os emblemas da Liga Portugal (football-data.org), com cache de 30 minutos.
- Variável de ambiente necessária no Netlify: `FOOTBALL_DATA_TOKEN`.

## Cloudflare Pages
- Sem comando de build; diretório de saída: `/` (raiz).
- `functions/api/fd.js` e `functions/api/crests.js` servem `/api/fd` e `/api/crests` com cache da Cloudflare.
- Variável de ambiente: `FOOTBALL_DATA_TOKEN`.
