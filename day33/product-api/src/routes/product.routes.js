import { Router } from 'express';
import validate from '../middlewares/validate.js';
import * as controller from '../controllers/product.controller.js';
import {
  createProductSchema,
  updateProductSchema,
  productIdSchema,
  listProductQuerySchema,
} from '../validations/product.validation.js';

const router = Router();

router.get(
  '/',
  validate({ query: listProductQuerySchema }),
  controller.listProducts
);
router.get(
  '/:id',
  validate({ params: productIdSchema }),
  controller.getProductById
);
router.post(
  '/',
  validate({ body: createProductSchema }),
  controller.createProduct
);
router.patch(
  '/:id',
  validate({ params: productIdSchema, body: updateProductSchema }),
  controller.updateProduct
);
router.delete(
  '/:id',
  validate({ params: productIdSchema }),
  controller.deleteProduct
);

export default router;
