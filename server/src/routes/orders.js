import { Router } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import {
  createOrderSchema,
  listOrdersQuerySchema,
  updateOrderStatusSchema,
} from '../validation/orderSchemas.js';
import {
  createOrder,
  listOrders,
  getOrderByNumber,
  updateOrderStatus,
} from '../services/orderService.js';

function formatZodIssues(zodError) {
  return zodError.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));
}

export function createOrdersRouter(pool) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const rawQuery = {
        status: req.query.status ? String(req.query.status) : undefined,
        search: req.query.search ? String(req.query.search) : undefined,
      };
      const parsed = listOrdersQuerySchema.safeParse(rawQuery);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Invalid order filter parameters',
          formatZodIssues(parsed.error)
        );
      }

      const result = await listOrders(pool, parsed.data);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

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

  router.get('/:orderNumber', async (req, res, next) => {
    try {
      const order = await getOrderByNumber(pool, req.params.orderNumber);
      res.status(200).json({ order });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:orderNumber/status', async (req, res, next) => {
    try {
      const parsed = updateOrderStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Invalid order status value',
          formatZodIssues(parsed.error)
        );
      }

      const order = await updateOrderStatus(pool, req.params.orderNumber, parsed.data.status);
      res.status(200).json({ order });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
