#!/usr/bin/env node
// Server MCP (stdio) di Movie Trip: espone l'API OMDb a Claude e all'app artefatto.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { createOmdb } from '@movie-trip/omdb';

const omdb = createOmdb();
const server = new McpServer({ name: 'omdb', version: '0.1.0' });

const run = (fn) => async (args) => {
  try {
    const data = await fn(args);
    return { content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data };
  } catch (err) {
    return { content: [{ type: 'text', text: err.message }], isError: true };
  }
};

server.registerTool('search_titles', {
  description: 'Cerca film, serie o episodi per titolo. Fino a 10 risultati per pagina, con ID IMDb.',
  annotations: { readOnlyHint: true, openWorldHint: true },
  inputSchema: {
    query: z.string().describe('Titolo o parte del titolo'),
    type: z.enum(['movie', 'series', 'episode']).optional(),
    year: z.number().int().optional(),
    page: z.number().int().min(1).max(100).optional(),
  },
}, run(({ query, type, year, page }) => omdb.searchTitles({ query, type, year, page })));

server.registerTool('get_title', {
  description: 'Dettagli di un titolo: trama, cast, regia, voti IMDb/Rotten Tomatoes/Metacritic. Indica imdb_id (es. tt0111161) oppure title.',
  annotations: { readOnlyHint: true, openWorldHint: true },
  inputSchema: {
    imdb_id: z.string().optional(),
    title: z.string().optional(),
    year: z.number().int().optional(),
    full_plot: z.boolean().optional(),
  },
}, run(({ imdb_id, title, year, full_plot }) => omdb.getTitle({ imdbId: imdb_id, title, year, fullPlot: full_plot })));

server.registerTool('get_episodes', {
  description: 'Episodi di una stagione di una serie (imdb_id della serie).',
  annotations: { readOnlyHint: true, openWorldHint: true },
  inputSchema: { imdb_id: z.string(), season: z.number().int().min(1) },
}, run(({ imdb_id, season }) => omdb.getEpisodes({ imdbId: imdb_id, season })));

await server.connect(new StdioServerTransport());
