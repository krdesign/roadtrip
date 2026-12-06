// API Node.js di Movie Trip: fa da tramite verso OMDb (la chiave resta sul server)
// e serve l'app React compilata da web/dist.
import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createOmdb, OmdbError, schemas as s } from '@movie-trip/omdb';

// I parametri in query string arrivano come testo (o array se ripetuti): z.coerce + schemi rigidi.
const num = (schema) => z.coerce.number().pipe(schema);
const searchQuery = z.object({
  q: s.searchText,
  type: s.titleType.optional(),
  year: num(s.year).optional(),
  page: num(s.page).default(1),
});
const titleParams = z.object({ id: s.imdbId });
const titleQuery = z.object({ plot: z.enum(['short', 'full']).default('short') });
const seasonParams = z.object({ id: s.imdbId, season: num(s.season) });

// Errori a monte che non vanno mostrati così come sono al client (es. chiave non valida).
function publicError(err) {
  if (err instanceof z.ZodError) {
    return [400, err.issues.map((i) => `${i.path.join('.') || 'richiesta'}: ${i.message}`).join('; ')];
  }
  if (err instanceof OmdbError) {
    if (err.status === 404 || err.status === 400) return [err.status, err.message];
    if (err.status === 429) return [503, 'Limite giornaliero di OMDb raggiunto. Riprova più tardi.'];
    return [502, 'Servizio dati non disponibile.'];
  }
  return [500, 'Errore interno.'];
}

export function createApp({ omdb = createOmdb(), distDir, rateLimitPerMinute = 60, logger = console } = {}) {
  const app = express();
  app.disable('x-powered-by');
  // Dietro un proxy (Render, Fly, nginx...) imposta TRUST_PROXY=1 perché il limite sia per IP reale.
  app.set('trust proxy', Number(process.env.TRUST_PROXY || 0));

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        'style-src': ["'self'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com'],
      },
    },
  }));

  app.use('/api', rateLimit({ windowMs: 60_000, limit: rateLimitPerMinute, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Troppe richieste. Riprova tra un minuto.' } }));

  const route = (fn) => async (req, res) => {
    try {
      res.set('Cache-Control', 'private, max-age=300');
      res.json(await fn(req));
    } catch (err) {
      const [status, message] = publicError(err);
      if (status >= 500) logger.error(`[api] ${req.method} ${req.path}:`, err.message);
      res.status(status).json({ error: message });
    }
  };

  app.get('/api/search', route((req) => {
    const { q, type, year, page } = searchQuery.parse(req.query);
    return omdb.searchTitles({ query: q, type, year, page });
  }));

  app.get('/api/title/:id', route((req) => {
    const { id } = titleParams.parse(req.params);
    const { plot } = titleQuery.parse(req.query);
    return omdb.getTitle({ imdbId: id, fullPlot: plot === 'full' });
  }));

  app.get('/api/series/:id/season/:season', route((req) => {
    const { id, season } = seasonParams.parse(req.params);
    return omdb.getEpisodes({ imdbId: id, season });
  }));

  app.get('/api/health', (_req, res) => res.json({ ok: true, key: Boolean(process.env.OMDB_API_KEY) }));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint inesistente.' }));

  const dist = distDir ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/dist');
  app.use(express.static(dist, { index: 'index.html', dotfiles: 'ignore' }));
  app.get(/^\/(?!api\/).*/, (_req, res, next) => res.sendFile(path.join(dist, 'index.html'), (err) => err && next()));

  return app;
}
