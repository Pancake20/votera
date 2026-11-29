import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { FRONTEND_URL, NODE_ENV, PATHS, PORT } from './config.js';
import { initDb, db } from './db/index.js';
import { publicRouter } from './routes/public.js';
import { paymentRouter } from './routes/payments.js';
import { adminRouter } from './routes/admin.js';

fs.mkdirSync(PATHS.uploadsDir, { recursive: true });

const app = express();
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(cors({
  origin: [FRONTEND_URL, 'http://localhost:5200', 'http://127.0.0.1:5200'],
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));

app.use('/uploads', express.static(PATHS.uploadsDir, { maxAge: '7d', immutable: false }));
app.use('/api', publicRouter);
app.use('/api/payments', paymentRouter);
app.use('/api/admin', adminRouter);

if (NODE_ENV === 'production') {
  app.use(express.static(PATHS.distDir, { maxAge: '1y', index: false }));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    return res.sendFile(path.join(PATHS.distDir, 'index.html'));
  });
}

app.use((req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }));

app.use((error, req, res, next) => {
  console.error('[votera]', error);
  if (res.headersSent) return next(error);
  const status = error.status || (error.name === 'MulterError' ? 400 : 500);
  return res.status(status).json({ error: error.message || 'Terjadi kesalahan pada server.' });
});

await initDb();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Votera API ready on http://localhost:${PORT} (${db.mode} storage)`);
});
