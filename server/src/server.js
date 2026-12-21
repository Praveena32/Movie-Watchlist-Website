import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { JsonStore } from './store.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataFile = process.env.DATA_FILE ?? path.resolve(here, '../data/movies.json');
const seedFile = path.resolve(here, '../data/movies.seed.json');
const port = Number(process.env.PORT ?? 4000);

const store = new JsonStore(dataFile, seedFile);
await store.init();

const app = createApp({ store, clientDist: path.resolve(here, '../../client/dist') });
app.listen(port, () => {
  console.log(`Movie Watchlist API running at http://localhost:${port}/api`);
  console.log(`Data file: ${dataFile}`);
});
