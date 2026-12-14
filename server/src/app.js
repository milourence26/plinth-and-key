import express from 'express';
import cors from 'cors';
import { createHealthRouter } from './routes/health.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

export function createApp(pool, { corsOrigin = '*' } = {}) {
  const app = express();

  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/health', createHealthRouter(pool));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
