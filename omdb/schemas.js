// Regole di validazione condivise da API e server MCP.
import { z } from 'zod';

export const imdbId = z.string().regex(/^tt\d{7,10}$/, 'ID IMDb non valido (es. tt0111161)');
export const searchText = z.string().trim().min(1, 'Serve un testo di ricerca').max(100);
export const titleType = z.enum(['movie', 'series', 'episode']);
export const year = z.number().int().min(1870).max(2100);
export const page = z.number().int().min(1).max(100);
export const season = z.number().int().min(1).max(100);
