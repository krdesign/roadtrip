# Movie Trip

Un'app per cercare film e serie con i dati di [OMDb](https://www.omdbapi.com/), che li prende da IMDb.
Il frontend è in React (Vite), il backend in Node.js (Express); c'è anche un server MCP per usarla con Claude.

| Cartella | Contenuto |
|---|---|
| `web/` | App React: ricerca, locandine generate, scheda con valutazioni, episodi, lista "Da vedere" |
| `server/` | API Node.js (`/api/search`, `/api/title/:id`, `/api/series/:id/season/:n`) che serve anche l'app compilata |
| `mcp/` | Server MCP stdio (`search_titles`, `get_title`, `get_episodes`) |
| `omdb/` | Client OMDb condiviso, con cache di 1 ora (la chiave gratuita permette 1000 richieste al giorno) |
| `old/` | Archivio: il vecchio tutorial "Build a Responsive Website in a Week" |

## Avvio
```bash
npm install
export OMDB_API_KEY=la_tua_chiave   # gratuita su https://www.omdbapi.com/apikey.aspx
npm run build && npm start          # http://localhost:3001
npm run dev                         # sviluppo: Vite su :5173 + API su :3001
npm test
```
Senza chiave o server l'app parte in **modalità demo** con 6 titoli d'esempio.

## Sicurezza
- Chiave OMDb solo lato server (variabile d'ambiente, mai nel frontend né nei log).
- Input validati con **zod** (API e MCP condividono gli stessi schemi in `omdb/schemas.js`).
- **helmet** (CSP, HSTS, nosniff, niente `x-powered-by`), **express-rate-limit** (60 richieste/min per IP sulle API).
- Cache **lru-cache** limitata (500 voci, 1 ora).
- Errori interni e problemi di chiave non vengono mostrati al client.
- Il server ascolta su `127.0.0.1` per default (`HOST=0.0.0.0` per esporlo; dietro un proxy imposta `TRUST_PROXY=1`).

## Server MCP
Claude Code:
```bash
claude mcp add omdb -e OMDB_API_KEY=la_tua_chiave -- node /percorso/movie-trip/mcp/index.js
```
Claude Desktop (`claude_desktop_config.json`):
```json
{ "mcpServers": { "omdb": { "command": "node", "args": ["/percorso/movie-trip/mcp/index.js"], "env": { "OMDB_API_KEY": "la_tua_chiave" } } } }
```
Il server deve chiamarsi `omdb`: l'artefatto Movie Trip su Claude lo usa come `host:omdb`.
