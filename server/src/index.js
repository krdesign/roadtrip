import { createApp } from './app.js';

if (!process.env.OMDB_API_KEY) console.warn('OMDB_API_KEY non impostata: l\'app partirà in modalità demo.');

const port = Number(process.env.PORT || 3001);
const host = process.env.HOST || '127.0.0.1';
createApp().listen(port, host, () => console.log(`Movie Trip su http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`));
