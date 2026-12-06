import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createOmdb, OmdbError } from './index.js';

function fakeFetch(body) {
  const calls = [];
  const fn = async (url) => {
    calls.push(String(url));
    return { json: async () => body };
  };
  fn.calls = calls;
  return fn;
}

test('searchTitles normalizza la risposta e passa i parametri', async () => {
  const f = fakeFetch({ Response: 'True', totalResults: '2', Search: [{ Title: 'A' }, { Title: 'B' }] });
  const omdb = createOmdb({ apiKey: 'k', fetchImpl: f });
  const r = await omdb.searchTitles({ query: 'matrix', type: 'movie' });
  assert.equal(r.total, 2);
  assert.equal(r.results.length, 2);
  assert.match(f.calls[0], /s=matrix/);
  assert.match(f.calls[0], /type=movie/);
  assert.match(f.calls[0], /apikey=k/);
});

test('cache: la seconda chiamata uguale non rifà la richiesta', async () => {
  const f = fakeFetch({ Response: 'True', Title: 'X' });
  const omdb = createOmdb({ apiKey: 'k', fetchImpl: f });
  await omdb.getTitle({ imdbId: 'tt1' });
  await omdb.getTitle({ imdbId: 'tt1' });
  assert.equal(f.calls.length, 1);
});

test('errori OMDb diventano OmdbError con stato HTTP', async () => {
  const omdb = createOmdb({ apiKey: 'k', fetchImpl: fakeFetch({ Response: 'False', Error: 'Movie not found!' }) });
  await assert.rejects(omdb.getTitle({ title: 'zzz' }), (e) => e instanceof OmdbError && e.status === 404);
});

test('senza chiave fallisce subito', async () => {
  const omdb = createOmdb({ apiKey: '', fetchImpl: fakeFetch({}) });
  await assert.rejects(omdb.getTitle({ imdbId: 'tt1' }), /OMDB_API_KEY/);
});
