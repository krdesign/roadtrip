// Dati d'esempio per la modalità demo (valori indicativi, possono differire da OMDb).
const titles = [
  { imdbID: 'tt0111161', Title: 'The Shawshank Redemption', Year: '1994', Type: 'movie', Rated: 'R', Runtime: '142 min', Genre: 'Drama', Director: 'Frank Darabont', Writer: 'Stephen King, Frank Darabont', Actors: 'Tim Robbins, Morgan Freeman, Bob Gunton', Country: 'United States', Language: 'English', Plot: 'Il banchiere Andy Dufresne, condannato all\'ergastolo per un omicidio che giura di non aver commesso, stringe un\'amicizia lunga vent\'anni con Red, un detenuto che sa procurarsi qualsiasi cosa, e non smette mai di sperare.', imdbRating: '9.3', imdbVotes: '3,000,000', Ratings: [{ Source: 'Internet Movie Database', Value: '9.3/10' }, { Source: 'Rotten Tomatoes', Value: '89%' }, { Source: 'Metacritic', Value: '82/100' }] },
  { imdbID: 'tt0068646', Title: 'The Godfather', Year: '1972', Type: 'movie', Rated: 'R', Runtime: '175 min', Genre: 'Crime, Drama', Director: 'Francis Ford Coppola', Writer: 'Mario Puzo, Francis Ford Coppola', Actors: 'Marlon Brando, Al Pacino, James Caan', Country: 'United States', Language: 'English, Italian, Latin', Plot: 'Il patriarca della famiglia Corleone affida a poco a poco il suo impero criminale al figlio Michael, che non voleva averci niente a che fare.', imdbRating: '9.2', imdbVotes: '2,100,000', Ratings: [{ Source: 'Internet Movie Database', Value: '9.2/10' }, { Source: 'Rotten Tomatoes', Value: '97%' }, { Source: 'Metacritic', Value: '100/100' }] },
  { imdbID: 'tt0118799', Title: 'Life Is Beautiful', Year: '1997', Type: 'movie', Rated: 'PG-13', Runtime: '116 min', Genre: 'Comedy, Drama, Romance', Director: 'Roberto Benigni', Writer: 'Vincenzo Cerami, Roberto Benigni', Actors: 'Roberto Benigni, Nicoletta Braschi, Giorgio Cantarini', Country: 'Italy', Language: 'Italian, German, English', Plot: 'Guido, libraio ebreo pieno di fantasia, deportato con il figlio in un campo di concentramento, lo convince che tutto sia un gioco a punti per proteggerlo dall\'orrore.', imdbRating: '8.6', imdbVotes: '760,000', Ratings: [{ Source: 'Internet Movie Database', Value: '8.6/10' }, { Source: 'Rotten Tomatoes', Value: '80%' }, { Source: 'Metacritic', Value: '59/100' }] },
  { imdbID: 'tt1375666', Title: 'Inception', Year: '2010', Type: 'movie', Rated: 'PG-13', Runtime: '148 min', Genre: 'Action, Adventure, Sci-Fi', Director: 'Christopher Nolan', Writer: 'Christopher Nolan', Actors: 'Leonardo DiCaprio, Joseph Gordon-Levitt, Elliot Page', Country: 'United States, United Kingdom', Language: 'English, Japanese, French', Plot: 'Dom Cobb ruba segreti entrando nei sogni delle persone. Per tornare a casa accetta il colpo opposto: impiantare un\'idea nella mente di un erede.', imdbRating: '8.8', imdbVotes: '2,600,000', Ratings: [{ Source: 'Internet Movie Database', Value: '8.8/10' }, { Source: 'Rotten Tomatoes', Value: '87%' }, { Source: 'Metacritic', Value: '74/100' }] },
  { imdbID: 'tt0110912', Title: 'Pulp Fiction', Year: '1994', Type: 'movie', Rated: 'R', Runtime: '154 min', Genre: 'Crime, Drama', Director: 'Quentin Tarantino', Writer: 'Quentin Tarantino, Roger Avary', Actors: 'John Travolta, Uma Thurman, Samuel L. Jackson', Country: 'United States', Language: 'English, Spanish, French', Plot: 'Due sicari, la moglie di un boss, un pugile in fuga e una coppia di rapinatori: storie di Los Angeles che si incrociano in un ordine tutto loro.', imdbRating: '8.9', imdbVotes: '2,300,000', Ratings: [{ Source: 'Internet Movie Database', Value: '8.9/10' }, { Source: 'Rotten Tomatoes', Value: '92%' }, { Source: 'Metacritic', Value: '95/100' }] },
  { imdbID: 'tt0903747', Title: 'Breaking Bad', Year: '2008–2013', Type: 'series', Rated: 'TV-MA', Runtime: '49 min', Genre: 'Crime, Drama, Thriller', Director: 'N/A', Writer: 'Vince Gilligan', Actors: 'Bryan Cranston, Aaron Paul, Anna Gunn', Country: 'United States', Language: 'English, Spanish', Plot: 'Un professore di chimica con una diagnosi di cancro si mette a produrre metanfetamina con un ex studente per assicurare un futuro alla famiglia.', imdbRating: '9.5', imdbVotes: '2,200,000', totalSeasons: '5', Ratings: [{ Source: 'Internet Movie Database', Value: '9.5/10' }] },
];

const episodes = {
  'tt0903747:1': ['Pilot', "Cat's in the Bag...", "...And the Bag's in the River", 'Cancer Man', 'Gray Matter', "Crazy Handful of Nothin'", 'A No-Rough-Stuff-Type Deal'],
};

const wait = (v) => new Promise((r) => setTimeout(() => r(v), 150));

export const demo = {
  search: ({ query, type }) => {
    const q = query.trim().toLowerCase();
    const hits = titles.filter((t) => (!q || t.Title.toLowerCase().includes(q)) && (!type || t.Type === type));
    const list = hits.length ? hits : titles;
    return wait({ total: list.length, page: 1, results: list.map(({ Title, Year, imdbID, Type }) => ({ Title, Year, imdbID, Type })) });
  },
  title: (id) => wait(titles.find((t) => t.imdbID === id)),
  episodes: (id, season) => {
    const names = episodes[`${id}:${season}`] || [];
    return wait({ Title: 'Breaking Bad', Season: String(season), totalSeasons: '5', Episodes: names.map((Title, i) => ({ Title, Episode: String(i + 1), Released: 'N/A', imdbRating: 'N/A', imdbID: `${id}-${season}-${i + 1}` })) });
  },
};
