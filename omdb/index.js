// Client OMDb condiviso da server API e server MCP.
import { LRUCache } from 'lru-cache';

export * as schemas from './schemas.js';
const OMDB_URL = 'https://www.omdbapi.com/';

export class OmdbError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

function statusFor(message) {
  if (/not found/i.test(message)) return 404;
  if (/api key/i.test(message)) return 401;
  if (/limit/i.test(message)) return 429;
  return 502;
}

export function createOmdb({ apiKey = process.env.OMDB_API_KEY, fetchImpl = fetch, ttlMs = 60 * 60 * 1000, maxEntries = 500 } = {}) {
  // Cache limitata: tante ricerche diverse non possono far crescere la memoria senza fine.
  const cache = new LRUCache({ max: maxEntries, ttl: ttlMs });

  async function call(params) {
    if (!apiKey) throw new OmdbError('Variabile OMDB_API_KEY non impostata.', 500);
    const url = new URL(OMDB_URL);
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    }
    const cacheKey = url.search;
    const hit = cache.get(cacheKey);
    if (hit) return hit;

    url.searchParams.set('apikey', apiKey);
    let data;
    try {
      const res = await fetchImpl(url, { signal: AbortSignal.timeout(15000) });
      data = await res.json();
    } catch {
      // Niente dettagli dell'errore di rete: potrebbero contenere l'URL con la chiave.
      throw new OmdbError('OMDb non raggiungibile.');
    }
    if (data.Response === 'False') {
      const msg = data.Error || 'Errore OMDb sconosciuto';
      throw new OmdbError(msg, statusFor(msg));
    }
    cache.set(cacheKey, data);
    return data;
  }

  return {
    async searchTitles({ query, type, year, page = 1 }) {
      if (!query) throw new OmdbError('Serve un testo di ricerca.', 400);
      const data = await call({ s: query, type, y: year, page });
      return { total: Number(data.totalResults || 0), page: Number(page), results: data.Search || [] };
    },
    async getTitle({ imdbId, title, year, fullPlot = false }) {
      if (!imdbId && !title) throw new OmdbError('Serve imdbId oppure title.', 400);
      return call({ i: imdbId, t: title, y: year, plot: fullPlot ? 'full' : 'short' });
    },
    async getEpisodes({ imdbId, season }) {
      if (!imdbId || !season) throw new OmdbError('Servono imdbId e season.', 400);
      return call({ i: imdbId, Season: season });
    },
  };
}
