import { useEffect, useState } from 'react';
import { connect, explain } from './api.js';
import { Poster } from './Poster.jsx';

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage non disponibile */ } },
};

const MODES = {
  mcp: 'Dati live da OMDb, tramite il server omdb sul tuo dispositivo',
  api: 'Dati live da OMDb, tramite il server Node.js',
  demo: 'Modalità demo: 6 titoli d\'esempio, valori indicativi',
};

function ratingPct({ Source, Value }) {
  if (Value.endsWith('%')) return parseFloat(Value);
  const [a, b] = Value.split('/').map(parseFloat);
  return b ? (a / b) * 100 : 0;
}
const SOURCE = { 'Internet Movie Database': 'IMDb', 'Rotten Tomatoes': 'Rotten Tomatoes', Metacritic: 'Metacritic' };
const na = (v) => (v && v !== 'N/A' ? v : null);

export default function App() {
  const [api, setApi] = useState(null);
  const [query, setQuery] = useState(() => store.get('mt.query', ''));
  const [type, setType] = useState('');
  const [list, setList] = useState({ results: [], total: 0, page: 0 });
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [season, setSeason] = useState(1);
  const [eps, setEps] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [watch, setWatch] = useState(() => store.get('mt.watch', []));

  useEffect(() => { connect().then(setApi); }, []);
  useEffect(() => {
    if (!api) return;
    const q = query.trim() || (api.kind === 'demo' ? '' : 'Star');
    setQuery(q);
    search(1, null, q);
  }, [api]); // eslint-disable-line react-hooks/exhaustive-deps

  async function search(page = 1, e, q = query.trim()) {
    e?.preventDefault();
    if (!api || (!q && api.kind !== 'demo')) return;
    setBusy(true); setError('');
    store.set('mt.query', q);
    try {
      const r = await api.search({ query: q, type, page });
      setList((prev) => ({ ...r, results: page > 1 ? [...prev.results, ...r.results] : r.results }));
      if (page === 1 && r.results[0]) open(r.results[0].imdbID, false);
    } catch (err) {
      if (page === 1) setList({ results: [], total: 0, page: 0 });
      setError(explain(err));
    } finally { setBusy(false); }
  }

  async function open(id, scroll = true) {
    setSelected(id); setDetail(null); setEps(null); setSeason(1);
    try {
      const d = await api.title(id);
      setDetail(d);
      if (scroll && window.matchMedia('(max-width: 900px)').matches) document.getElementById('detail')?.scrollIntoView({ behavior: 'smooth' });
    } catch (err) { setError(explain(err)); }
  }

  useEffect(() => {
    if (!api || detail?.Type !== 'series') return;
    setEps(null);
    api.episodes(detail.imdbID, season).then(setEps, (err) => setEps({ error: explain(err) }));
  }, [api, detail, season]);

  function toggleWatch(t) {
    const next = watch.some((w) => w.imdbID === t.imdbID)
      ? watch.filter((w) => w.imdbID !== t.imdbID)
      : [...watch, { imdbID: t.imdbID, Title: t.Title, Year: t.Year, Type: t.Type }];
    setWatch(next); store.set('mt.watch', next);
  }

  const more = list.results.length < list.total;
  const inWatch = detail && watch.some((w) => w.imdbID === detail.imdbID);

  return (
    <>
      <header className="band top">
        <div className="brand">
          <h1>Movie Trip</h1>
          <p className={`mode ${api?.kind || ''}`}>{api ? MODES[api.kind] : 'Connessione in corso…'}</p>
        </div>
        <form className="search" onSubmit={(e) => search(1, e)} role="search">
          <label htmlFor="q" className="sr">Cerca un titolo</label>
          <input id="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cerca un film o una serie" autoComplete="off" />
          <label htmlFor="type" className="sr">Tipo</label>
          <select id="type" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Tutto</option>
            <option value="movie">Film</option>
            <option value="series">Serie</option>
            <option value="episode">Episodi</option>
          </select>
          <button type="submit" disabled={!api || busy}>{busy ? 'Cerco…' : 'Cerca'}</button>
        </form>
      </header>

      {api?.kind === 'demo' && (
        <p className="band note">
          Per i dati veri: apri questa pagina nell'app Claude con il server MCP <code>omdb</code> installato, oppure avvia il progetto con <code>npm start</code>.
          {api.reason === 'server_not_connected' && ' Il server omdb non risulta attivo.'}
        </p>
      )}
      {error && <p className="band error" role="alert">{error}</p>}

      <main className="band layout">
        <section aria-label="Risultati">
          <h2 className="count">{list.total ? `${list.total.toLocaleString('it-IT')} risultati` : busy ? 'Ricerca…' : 'Nessun risultato'}</h2>
          <ul className="grid">
            {list.results.map((t) => (
              <li key={t.imdbID}>
                <button className={`card ${selected === t.imdbID ? 'on' : ''}`} onClick={() => open(t.imdbID)} aria-pressed={selected === t.imdbID}>
                  <Poster id={t.imdbID} title={t.Title} year={t.Year} type={t.Type} />
                </button>
              </li>
            ))}
          </ul>
          {more && <button className="ghost more" onClick={() => search(list.page + 1)} disabled={busy}>Altri risultati</button>}

          {watch.length > 0 && (
            <div className="watch">
              <h2>Da vedere</h2>
              <ul>
                {watch.map((w) => (
                  <li key={w.imdbID}>
                    <button className="link" onClick={() => open(w.imdbID)}>{w.Title}</button>
                    <span>{w.Year}</span>
                    <button className="x" onClick={() => toggleWatch(w)} aria-label={`Togli ${w.Title}`}>×</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <article id="detail" className="detail" aria-live="polite">
          {!detail && <p className="empty">{selected ? 'Carico la scheda…' : 'Scegli un titolo per vedere la scheda.'}</p>}
          {detail && (
            <>
              <div className="head">
                <Poster id={detail.imdbID} title={detail.Title} year={detail.Year} type={detail.Type} size="big" />
                <div>
                  <h2>{detail.Title}</h2>
                  <p className="meta">
                    {[detail.Year, na(detail.Runtime), na(detail.Rated), na(detail.Genre)].filter(Boolean).map((m) => <span key={m}>{m}</span>)}
                  </p>
                  <div className="actions">
                    <button onClick={() => toggleWatch(detail)} className={inWatch ? 'ghost' : ''}>{inWatch ? 'Togli da “Da vedere”' : 'Aggiungi a “Da vedere”'}</button>
                    <a href={`https://www.imdb.com/title/${encodeURIComponent(detail.imdbID)}/`} target="_blank" rel="noreferrer">Apri su IMDb</a>
                  </div>
                </div>
              </div>

              {detail.Ratings?.length > 0 && (
                <ul className="ratings">
                  {detail.Ratings.map((r) => (
                    <li key={r.Source}>
                      <span className="src">{SOURCE[r.Source] || r.Source}</span>
                      <span className="bar"><i style={{ width: `${ratingPct(r)}%` }} /></span>
                      <span className="val">{r.Value}</span>
                    </li>
                  ))}
                </ul>
              )}
              {na(detail.imdbVotes) && <p className="votes">{detail.imdbVotes} voti su IMDb</p>}

              {na(detail.Plot) && <p className="plot">{detail.Plot}</p>}

              <dl className="facts">
                {[['Regia', detail.Director], ['Scrittura', detail.Writer], ['Cast', detail.Actors], ['Paese', detail.Country], ['Lingua', detail.Language], ['Premi', detail.Awards], ['Incassi', detail.BoxOffice]]
                  .filter(([, v]) => na(v))
                  .map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>

              {detail.Type === 'series' && (
                <section className="eps">
                  <div className="eps-head">
                    <h3>Episodi</h3>
                    <label htmlFor="season">Stagione</label>
                    <select id="season" value={season} onChange={(e) => setSeason(Number(e.target.value))}>
                      {Array.from({ length: Number(detail.totalSeasons) || 1 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                    </select>
                  </div>
                  {!eps && <p className="empty">Carico gli episodi…</p>}
                  {eps?.error && <p className="error">{eps.error}</p>}
                  {eps?.Episodes && (eps.Episodes.length ? (
                    <ol className="eplist">
                      {eps.Episodes.map((e) => (
                        <li key={e.imdbID}>
                          <span className="n">{e.Episode}</span>
                          <span className="t">{e.Title}</span>
                          <span className="r">{na(e.imdbRating) ? `★ ${e.imdbRating}` : ''}</span>
                        </li>
                      ))}
                    </ol>
                  ) : <p className="empty">Nessun episodio per questa stagione nei dati d'esempio.</p>)}
                </section>
              )}
            </>
          )}
        </article>
      </main>
      <footer className="band foot">Dati da OMDb API (omdbapi.com), non affiliata a IMDb. Le locandine sono generate.</footer>
    </>
  );
}
