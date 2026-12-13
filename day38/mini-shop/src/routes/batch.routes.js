const express = require('express');
const prisma = require('../prisma');

const router = express.Router();

const isPositiveInt = (value) => Number.isInteger(value) && value > 0;

// 3.1 PATCH /batch/products/price — tăng/giảm giá theo % cho cả danh mục
router.patch('/products/price', async (req, res, next) => {
  try {
    const { categoryId, percent } = req.body || {};

    if (!isPositiveInt(categoryId)) {
      return res.status(400).json({ message: 'categoryId phải là số nguyên dương' });
    }
    if (typeof percent !== 'number' || Number.isNaN(percent) || percent < -50 || percent > 100) {
      return res.status(400).json({ message: 'percent phải nằm trong khoảng -50..100' });
    }

    const result = await prisma.product.updateMany({
      where: { categoryId: Number(categoryId) },
      data: { price: { multiply: 1 + percent / 100 } },
    });

    res.json({ updated: result.count });
  } catch (err) {
    next(err);
  }
});

// 3.2 PATCH /batch/products/deactivate — đặt isActive = false cho danh sách id
router.patch('/products/deactivate', async (req, res, next) => {
  try {
    const { ids } = req.body || {};

    if (!Array.isArray(ids) || ids.length === 0 || !ids.every(isPositiveInt)) {
      return res.status(400).json({ message: 'ids phải là mảng số nguyên dương không rỗng' });
    }

    const result = await prisma.product.updateMany({
      where: { id: { in: ids } },
      data: { isActive: false },
    });

    res.json({ updated: result.count });
  } catch (err) {
    next(err);
  }
});

// 3.3 PATCH /batch/orders/cancel-expired — huỷ mọi đơn PENDING tạo trước đây hơn 7 ngày
router.patch('/orders/cancel-expired', async (req, res, next) => {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const result = await prisma.order.updateMany({
      where: {
        status: 'PENDING',
        createdAt: { lt: sevenDaysAgo },
      },
      data: { status: 'CANCELLED' },
    });

    res.json({ updated: result.count });
  } catch (err) {
    next(err);
  }
});

// 3.4 PATCH /batch/products/stock — cập nhật tồn kho từng sản phẩm trong transaction
router.patch('/products/stock', async (req, res, next) => {
  try {
    const { items } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'items phải là mảng không rỗng' });
    }

    const seenIds = new Set();
    for (const item of items) {
      if (
        !item ||
        !isPositiveInt(item.id) ||
        !Number.isInteger(item.stock) ||
        item.stock < 0
      ) {
        return res.status(400).json({
          message: 'Mỗi item phải có id nguyên dương và stock là số nguyên >= 0',
        });
      }
      if (seenIds.has(item.id)) {
        return res.status(400).json({ message: `Trùng lặp id=${item.id} trong items` });
      }
      seenIds.add(item.id);
    }

    const ids = items.map((it) => it.id);
    const existingCount = await prisma.product.count({
      where: { id: { in: ids } },
    });
    if (existingCount !== ids.length) {
      return res.status(404).json({ message: 'Có sản phẩm không tồn tại' });
    }

    const updated = await prisma.$transaction(
      items.map((it) =>
        prisma.product.update({
          where: { id: it.id },
          data: { stock: it.stock },
          select: { id: true, name: true, stock: true },
        })
      )
    );

    res.json({ updated: updated.length, products: updated });
  } catch (err) {
    if (err && err.code === 'P2025') {
      return res.status(404).json({ message: 'Có sản phẩm không tồn tại' });
    }
    next(err);
  }
});

module.exports = router;
