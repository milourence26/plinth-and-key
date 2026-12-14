import { Router } from 'express';
import {
  listCategories,
  listProducts,
  getProductBySlug,
} from '../services/catalogService.js';

export function createCatalogRouter(pool) {
  const router = Router();

  router.get('/categories', async (_req, res, next) => {
    try {
      const categories = await listCategories(pool);
      res.status(200).json({ categories });
    } catch (err) {
      next(err);
    }
  });

  router.get('/products', async (req, res, next) => {
    try {
      const products = await listProducts(pool, {
        category: req.query.category,
        search: req.query.search,
        sort: req.query.sort,
        inStock: req.query.inStock,
      });
      res.status(200).json({ products });
    } catch (err) {
      next(err);
    }
  });

  router.get('/products/:slug', async (req, res, next) => {
    try {
      const product = await getProductBySlug(pool, req.params.slug);
      res.status(200).json({ product });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
