import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from './app.js';
import { OmdbError } from '@movie-trip/omdb';

const calls = [];
const fakeOmdb = {
  async searchTitles(args) { calls.push(args); return { total: 1, page: args.page, results: [{ Title: 'X', imdbID: 'tt0000001' }] }; },
  async getTitle({ imdbId }) {
    if (imdbId === 'tt9999999') throw new OmdbError('Invalid API key!', 401);
    if (imdbId === 'tt8888888') throw new Error('segreto interno');
    return { imdbID: imdbId };
  },
  async getEpisodes({ imdbId, season }) { return { imdbId, season }; },
};
const silent = { error() {} };
const app = createApp({ omdb: fakeOmdb, distDir: '/nonexistent', logger: silent });

test('ricerca valida passa parametri tipizzati', async () => {
  const r = await request(app).get('/api/search?q=matrix&type=movie&page=2').expect(200);
  assert.equal(r.body.total, 1);
  assert.deepEqual(calls.at(-1), { query: 'matrix', type: 'movie', year: undefined, page: 2 });
});

test('parametri non validi → 400', async () => {
  await request(app).get('/api/search').expect(400);
  await request(app).get('/api/search?q=a&type=porn').expect(400);
  await request(app).get('/api/search?q=a&page=999').expect(400);
  await request(app).get(`/api/search?q=${'a'.repeat(101)}`).expect(400);
  await request(app).get('/api/search?q=a&q=b').expect(400); // parametro ripetuto = array
  await request(app).get('/api/title/../../etc/passwd').expect(404);
  await request(app).get('/api/title/tt1;drop').expect(400);
  await request(app).get('/api/series/tt0903747/season/abc').expect(400);
});

test('errori interni e chiave non valida non vengono esposti', async () => {
  const a = await request(app).get('/api/title/tt9999999').expect(502);
  assert.doesNotMatch(a.body.error, /api key/i);
  const b = await request(app).get('/api/title/tt8888888').expect(500);
  assert.doesNotMatch(b.body.error, /segreto/);
});

test('header di sicurezza presenti, x-powered-by assente', async () => {
  const r = await request(app).get('/api/health');
  assert.ok(r.headers['content-security-policy']);
  assert.equal(r.headers['x-content-type-options'], 'nosniff');
  assert.equal(r.headers['x-powered-by'], undefined);
});

test('rate limit sulle API', async () => {
  const small = createApp({ omdb: fakeOmdb, distDir: '/nonexistent', rateLimitPerMinute: 2, logger: silent });
  await request(small).get('/api/title/tt0000001').expect(200);
  await request(small).get('/api/title/tt0000001').expect(200);
  await request(small).get('/api/title/tt0000001').expect(429);
});
