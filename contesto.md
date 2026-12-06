# Contesto chat

## 2026-12-06 — MCP per IMDb
- Domanda: esiste un MCP che legge da IMDb?
- Esito: nessun connettore IMDb nel registro ufficiale Claude.
- Alternative: MCP della community (GitHub, cerca "imdb mcp" / "tmdb mcp"), basati su TMDB o OMDb API (gratuite con API key). L'API ufficiale IMDb è a pagamento (AWS Data Exchange).

## 2026-12-06 — MCP OMDb creato
- Cartella `omdb-mcp/`: `server.py` (SDK MCP Python 2.x, `MCPServer`), `requirements.txt`, `README.md`.
- Tool: `search_titles`, `get_title`, `get_episodes`. Chiave in env `OMDB_API_KEY`.
- Test: i tool risultano registrati; la chiamata reale non è testata (rete del container blocca omdbapi.com, nessuna chiave).
