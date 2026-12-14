import { Router } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import { createOrderSchema } from '../validation/orderSchemas.js';
import { createOrder } from '../services/orderService.js';

function formatZodIssues(zodError) {
  return zodError.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));
}

export function createOrdersRouter(pool) {
  const router = Router();

  router.post('/', async (req, res, next) => {
    try {
      const parsed = createOrderSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Please check your checkout details and try again',
          formatZodIssues(parsed.error)
        );
      }

      const order = await createOrder(pool, parsed.data);
      res.status(201).json({ order });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
