const express = require('express');
const prisma = require('../prisma');

const router = express.Router();

const parsePositiveInt = (value) => {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
};

// 1.1 GET /products — danh sách sản phẩm kèm tên danh mục; hỗ trợ ?categoryId=
router.get('/products', async (req, res, next) => {
  try {
    const where = {};

    if (req.query.categoryId !== undefined) {
      const categoryId = parsePositiveInt(req.query.categoryId);
      if (!categoryId) {
        return res.status(400).json({ message: 'categoryId phải là số nguyên dương' });
      }
      where.categoryId = categoryId;
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        category: {
          select: { id: true, name: true },
        },
      },
      orderBy: { id: 'asc' },
    });

    res.json(products);
  } catch (err) {
    next(err);
  }
});

// 1.5 GET /categories — danh sách danh mục kèm số sản phẩm của mỗi danh mục
router.get('/categories', async (req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: { id: 'asc' },
    });

    res.json(categories);
  } catch (err) {
    next(err);
  }
});

// 1.2 GET /categories/:id — thông tin danh mục + các sản phẩm đang isActive
router.get('/categories/:id', async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ message: 'id danh mục phải là số nguyên dương' });
    }

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        products: {
          where: { isActive: true },
          orderBy: { id: 'asc' },
        },
      },
    });

    if (!category) {
      return res.status(404).json({ message: 'Không tìm thấy danh mục' });
    }

    res.json(category);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
