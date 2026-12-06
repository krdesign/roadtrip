# omdb-mcp

Server MCP per l'API [OMDb](https://www.omdbapi.com/), che fornisce dati sui film presi da IMDb.

## Tool
- `search_titles(query, type?, year?, page?)`: cerca un titolo
- `get_title(imdb_id? | title?, year?, full_plot?)`: restituisce i dettagli e le valutazioni
- `get_episodes(imdb_id, season)`: restituisce gli episodi di una stagione

## Installazione
1. Chiedi una chiave gratuita su https://www.omdbapi.com/apikey.aspx
2. `pip install -r requirements.txt` (SDK MCP Python 2.x)

## Claude Code
```bash
claude mcp add omdb -e OMDB_API_KEY=LA_TUA_CHIAVE -- python3 /percorso/omdb-mcp/server.py
```

## Claude Desktop (`claude_desktop_config.json`)
```json
{
  "mcpServers": {
    "omdb": {
      "command": "python3",
      "args": ["/percorso/omdb-mcp/server.py"],
      "env": { "OMDB_API_KEY": "LA_TUA_CHIAVE" }
    }
  }
}
```
