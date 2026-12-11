import express from 'express';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { createApp } from './app.js';
import { seed } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4000;

const db = openDb();
if (seed(db)) console.log('Seeded sample project PRJ-001 with starter tasks.');

const app = createApp(db);

// Serve the built web app (web/dist) when present.
const webDist = path.resolve(__dirname, '..', '..', 'web', 'dist');
if (existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(webDist, 'index.html')));
}

app.listen(PORT, '0.0.0.0', () => console.log(`PM API listening on http://localhost:${PORT}`));
