const express = require('express');
const prisma = require('../prisma');

const router = express.Router();

// 2.1 GET /reports/revenue — thống kê doanh thu chỉ tính đơn PAID
router.get('/revenue', async (req, res, next) => {
  try {
    const stats = await prisma.order.aggregate({
      where: { status: 'PAID' },
      _sum: { total: true },
      _avg: { total: true },
      _max: { total: true },
      _count: { _all: true },
    });

    res.json({
      totalRevenue: stats._sum.total ?? 0,
      avgOrderValue: Math.round(stats._avg.total ?? 0),
      maxOrderValue: stats._max.total ?? 0,
      paidOrders: stats._count._all,
    });
  } catch (err) {
    next(err);
  }
});

// 2.2 GET /reports/orders-by-status — số đơn theo từng trạng thái
router.get('/orders-by-status', async (req, res, next) => {
  try {
    const grouped = await prisma.order.groupBy({
      by: ['status'],
      _count: { _all: true },
    });

    res.json(
      grouped.map((g) => ({
        status: g.status,
        count: g._count._all,
      }))
    );
  } catch (err) {
    next(err);
  }
});

// 2.3 GET /reports/price-by-category — thống kê giá và số sản phẩm theo danh mục
router.get('/price-by-category', async (req, res, next) => {
  try {
    const grouped = await prisma.product.groupBy({
      by: ['categoryId'],
      _min: { price: true },
      _max: { price: true },
      _avg: { price: true },
      _count: { _all: true },
      orderBy: { categoryId: 'asc' },
    });

    const categories = await prisma.category.findMany({
      where: { id: { in: grouped.map((g) => g.categoryId) } },
      select: { id: true, name: true },
    });
    const nameById = Object.fromEntries(categories.map((c) => [c.id, c.name]));

    res.json(
      grouped.map((g) => ({
        categoryId: g.categoryId,
        categoryName: nameById[g.categoryId],
        productCount: g._count._all,
        minPrice: g._min.price ?? 0,
        maxPrice: g._max.price ?? 0,
        avgPrice: Math.round(g._avg.price ?? 0),
      }))
    );
  } catch (err) {
    next(err);
  }
});

// 2.4 GET /reports/top-products?limit=5 — top N sản phẩm bán chạy (chỉ đơn PAID)
router.get('/top-products', async (req, res, next) => {
  try {
    const limit = req.query.limit !== undefined ? Number(req.query.limit) : 5;
    if (!Number.isInteger(limit) || limit <= 0) {
      return res.status(400).json({ message: 'limit phải là số nguyên dương' });
    }

    const grouped = await prisma.orderItem.groupBy({
      by: ['productId'],
      where: { order: { status: 'PAID' } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: limit,
    });

    const products = await prisma.product.findMany({
      where: { id: { in: grouped.map((g) => g.productId) } },
      select: { id: true, name: true },
    });
    const nameById = Object.fromEntries(products.map((p) => [p.id, p.name]));

    res.json(
      grouped.map((g) => ({
        productId: g.productId,
        name: nameById[g.productId],
        soldQuantity: g._sum.quantity ?? 0,
      }))
    );
  } catch (err) {
    next(err);
  }
});

// 2.5 GET /reports/top-customers — user sắp theo số đơn đã đặt, nhiều nhất trước
router.get('/top-customers', async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        _count: { select: { orders: true } },
      },
      orderBy: { orders: { _count: 'desc' } },
    });

    res.json(users);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
