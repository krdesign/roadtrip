# Contesto chat

## 2026-12-06 — MCP per IMDb
- Domanda: esiste un MCP che legge da IMDb?
- Esito: nessun connettore IMDb nel registro ufficiale Claude.
- Alternative: MCP della community (GitHub, cerca "imdb mcp" / "tmdb mcp"), basati su TMDB o OMDb API (gratuite con API key). L'API ufficiale IMDb è a pagamento (AWS Data Exchange).

## 2026-12-06 — MCP OMDb creato
- Cartella `omdb-mcp/`: `server.py` (SDK MCP Python 2.x, `MCPServer`), `requirements.txt`, `README.md`.
- Tool: `search_titles`, `get_title`, `get_episodes`. Chiave in env `OMDB_API_KEY`.
- Test: i tool risultano registrati; la chiamata reale non è testata (rete del container blocca omdbapi.com, nessuna chiave).

## 2026-12-06 — Contenuto del repo
- `krdesign/roadtrip`: tutorial "Build a Responsive Website in a Week" (Paul Robert Lloyd, .net magazine, 2012), in 5 parti.
- Ogni cartella `1-…`/`5-…` contiene `content.md` (testo), immagini e una `demo/` HTML/CSS (tranne la parte 5).
- `assets/design.fw.png`: mockup grafico. Sito finito sul branch `gh-pages` dell'originale.
- Aggiunte nostre: `contesto.md`, `omdb-mcp/`.

## 2026-12-06 — Riorganizzazione
- Vecchio tutorial spostato in `old/` (con il suo README). Focus ora su `omdb-mcp/`.
- Nuovo `README.md` in root che punta a `omdb-mcp/` e `old/`.

## 2026-12-06 — Movie Trip (React + Node.js)
- Nuovo nome progetto: **movie-trip**. Rinomina del repo GitHub NON fatta (proxy blocca le impostazioni): va fatta a mano da GitHub → Settings.
- Monorepo npm workspaces: `web/` (React 19 + Vite), `server/` (Express 5), `mcp/` (SDK MCP Node, sostituisce la versione Python, rimossa), `omdb/` (client condiviso + cache + test).
- Dati nell'app: artefatto → `host:omdb` (MCP locale, solo app Claude, solo proprietario); in locale → API Node; altrimenti demo (6 titoli).
- Artefatto pubblicato: "Movie Trip" https://claude.ai/artifact/NLoRHmjci6ZjbZjK7j9HiE (slug acd3a66b-8b8a-4b17-af53-7ca37bdae8b7), capability mcp dichiarata. Si ripubblica da `web/dist` dopo `npm run build`.
- Non testato con chiave reale (rete del container blocca omdbapi.com).
- Prossimi passi possibili: versione mobile (PWA o React Native/Expo), deploy del server Node.

## 2026-12-06 — Revisione sicurezza
- Aggiunte librerie: helmet, express-rate-limit, zod (validazione), lru-cache (cache limitata), supertest (test).
- Server diviso in `server/src/app.js` (createApp, testabile) e `index.js` (avvio, default 127.0.0.1).
- Schemi zod condivisi in `omdb/schemas.js` usati da API e MCP.
- Errori: client vede solo messaggi previsti; chiave non valida → 502 generico; errori di rete senza URL (evita leak della chiave).
- 9 test passano (`npm test`); npm audit: 0 vulnerabilità. Frontend: nessun HTML grezzo.
