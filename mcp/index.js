#!/usr/bin/env node
// Server MCP (stdio) di Movie Trip: espone l'API OMDb a Claude e all'app artefatto.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { createOmdb, OmdbError, schemas as s } from '@movie-trip/omdb';

const omdb = createOmdb();
const server = new McpServer({ name: 'omdb', version: '0.1.0' });

const run = (fn) => async (args) => {
  try {
    const data = await fn(args);
    return { content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data };
  } catch (err) {
    // Solo messaggi previsti; gli errori imprevisti restano generici.
    const msg = err instanceof OmdbError ? err.message : 'Errore interno del server omdb.';
    return { content: [{ type: 'text', text: msg }], isError: true };
  }
};

server.registerTool('search_titles', {
  description: 'Cerca film, serie o episodi per titolo. Fino a 10 risultati per pagina, con ID IMDb.',
  annotations: { readOnlyHint: true, openWorldHint: true },
  inputSchema: {
    query: s.searchText.describe('Titolo o parte del titolo'),
    type: s.titleType.optional(),
    year: s.year.optional(),
    page: s.page.optional(),
  },
}, run(({ query, type, year, page }) => omdb.searchTitles({ query, type, year, page })));

server.registerTool('get_title', {
  description: 'Dettagli di un titolo: trama, cast, regia, voti IMDb/Rotten Tomatoes/Metacritic. Indica imdb_id (es. tt0111161) oppure title.',
  annotations: { readOnlyHint: true, openWorldHint: true },
  inputSchema: {
    imdb_id: s.imdbId.optional(),
    title: s.searchText.optional(),
    year: s.year.optional(),
    full_plot: z.boolean().optional(),
  },
}, run(({ imdb_id, title, year, full_plot }) => omdb.getTitle({ imdbId: imdb_id, title, year, fullPlot: full_plot })));

server.registerTool('get_episodes', {
  description: 'Episodi di una stagione di una serie (imdb_id della serie).',
  annotations: { readOnlyHint: true, openWorldHint: true },
  inputSchema: { imdb_id: s.imdbId, season: s.season },
}, run(({ imdb_id, season }) => omdb.getEpisodes({ imdbId: imdb_id, season })));

await server.connect(new StdioServerTransport());
