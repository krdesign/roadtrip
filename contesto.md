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
