// Sceglie da dove arrivano i dati:
// - "mcp":  dentro l'artefatto Claude, tramite il server MCP locale "omdb" (host:omdb)
// - "api":  app servita dal server Node.js (/api/...)
// - "demo": nessuna delle due: dati d'esempio inclusi
import { demo } from './demo.js';

const HOST = 'host:omdb';

async function viaMcp() {
  if (!window.claude?.use) return null;
  const mcp = await window.claude.use('mcp').catch(() => null);
  if (!mcp) return null;
  const call = async (tool, input) => (await mcp.callTool(HOST, tool, input, { cache: { staleTime: 3600e3, gcTime: 86400e3 } })).payload;
  try {
    // Prova di connessione leggera: se il server locale non c'è, passa alla demo.
    await call('search_titles', { query: 'Inception' });
  } catch (err) {
    return { error: err };
  }
  return {
    kind: 'mcp',
    search: ({ query, type, page }) => call('search_titles', { query, ...(type && { type }), page }),
    title: (id) => call('get_title', { imdb_id: id, full_plot: true }),
    episodes: (id, season) => call('get_episodes', { imdb_id: id, season }),
  };
}

async function viaApi() {
  if (window.claude) return null;
  try {
    const r = await fetch('api/health');
    if (!r.ok || !(await r.json()).key) return null;
  } catch {
    return null;
  }
  const get = async (path) => {
    const r = await fetch(path);
    const body = await r.json();
    if (!r.ok) throw Object.assign(new Error(body.error || r.statusText), { code: 'tool_error' });
    return body;
  };
  return {
    kind: 'api',
    search: ({ query, type, page }) => get(`api/search?${new URLSearchParams({ q: query, page, ...(type && { type }) })}`),
    title: (id) => get(`api/title/${encodeURIComponent(id)}?plot=full`),
    episodes: (id, season) => get(`api/series/${encodeURIComponent(id)}/season/${season}`),
  };
}

export async function connect() {
  const mcp = await viaMcp();
  if (mcp && !mcp.error) return mcp;
  const api = await viaApi();
  if (api) return api;
  return { ...demo, kind: 'demo', reason: mcp?.error?.code || null };
}

export function explain(err) {
  switch (err?.code) {
    case 'server_not_connected': return 'Il server omdb non è attivo su questo dispositivo.';
    case 'cancelled': return 'Richiesta annullata.';
    case 'approval_required': return 'Serve la tua approvazione per usare il server omdb.';
    case 'not_in_manifest': return 'Accesso al server omdb non consentito per questa pagina.';
    case 'server_unavailable': return 'Server omdb momentaneamente non raggiungibile. Riprova.';
    default: return err?.message || 'Errore sconosciuto.';
  }
}
