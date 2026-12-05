import express from 'express';
import { db } from './lib/db.js';
import { cors } from './middleware/cors.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { apiRouter } from './routes/index.js';

export function createApp() {
  const app = express();

  app.use(express.json({ limit: '5mb' }));
  app.use(cors);

  app.get('/health', (req, res) => res.json({ ok: true, storage: db().kind }));
  app.use('/api', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
