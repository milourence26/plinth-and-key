import express from 'express';
import cors from 'cors';
import { createHealthRouter } from './routes/health.js';
import { createCatalogRouter } from './routes/catalog.js';
import { createOrdersRouter } from './routes/orders.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

export function createApp(pool, { corsOrigin = '*' } = {}) {
  const app = express();

  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/health', createHealthRouter(pool));
  app.use('/api', createCatalogRouter(pool));
  app.use('/api/orders', createOrdersRouter(pool));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
