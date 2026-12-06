// API Node.js di Movie Trip: fa da tramite verso OMDb (la chiave resta sul server)
// e serve l'app React compilata da web/dist.
import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createOmdb, OmdbError } from '@movie-trip/omdb';

const omdb = createOmdb();
const app = express();

const wrap = (fn) => async (req, res) => {
  try {
    res.json(await fn(req));
  } catch (err) {
    const status = err instanceof OmdbError ? err.status : 500;
    res.status(status).json({ error: err.message });
  }
};

app.get('/api/search', wrap((req) =>
  omdb.searchTitles({ query: req.query.q, type: req.query.type, year: req.query.year, page: req.query.page || 1 })));

app.get('/api/title/:id', wrap((req) =>
  omdb.getTitle({ imdbId: req.params.id, fullPlot: req.query.plot === 'full' })));

app.get('/api/series/:id/season/:season', wrap((req) =>
  omdb.getEpisodes({ imdbId: req.params.id, season: req.params.season })));

app.get('/api/health', (_req, res) => res.json({ ok: true, key: Boolean(process.env.OMDB_API_KEY) }));

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/dist');
app.use(express.static(dist));
app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));

const port = Number(process.env.PORT || 3001);
app.listen(port, () => console.log(`Movie Trip API su http://localhost:${port}`));
