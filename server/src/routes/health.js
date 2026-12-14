import { Router } from 'express';
import { AppError } from '../middleware/errorHandler.js';

export function createHealthRouter(pool) {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      await pool.query('SELECT 1 AS ok');
      res.status(200).json({ status: 'ok', database: 'connected' });
    } catch {
      next(new AppError(503, 'DB_UNAVAILABLE', 'Database connection failed'));
    }
  });

  return router;
}
