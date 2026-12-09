// Servidor local (desarrollo y VPS). En Vercel se usa api/index.js.
import './env.js';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import app from './app.js';
import { UPLOADS_DIR } from './store.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(dir, '..', 'dist');
const PORT = process.env.PORT || 3001;

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get('*', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
}

app.listen(PORT, () => console.log('SEVARA en http://localhost:' + PORT));
