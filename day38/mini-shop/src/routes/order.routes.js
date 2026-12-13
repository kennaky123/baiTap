const express = require('express');
const prisma = require('../prisma');

const router = express.Router();

const isPositiveInt = (value) => Number.isInteger(value) && value > 0;

// 1.3 GET /users/:id/orders — đơn của user, mỗi đơn có danh sách item kèm tên sản phẩm, mới nhất trước
router.get('/users/:id/orders', async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    if (!isPositiveInt(userId)) {
      return res.status(400).json({ message: 'userId phải là số nguyên dương' });
    }

    const orders = await prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        status: true,
        total: true,
        createdAt: true,
        items: {
          select: {
            quantity: true,
            price: true,
            product: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// 1.4 POST /orders — tạo đơn mới, kiểm tra hợp lệ + tồn kho, tính tổng ở server và trừ kho trong transaction
router.post('/orders', async (req, res, next) => {
  try {
    const { userId, items } = req.body || {};

    // 1. Validate body: userId là số nguyên dương, items là mảng không rỗng, productId & quantity > 0
    if (!isPositiveInt(userId)) {
      return res.status(400).json({ message: 'userId phải là số nguyên dương' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'items phải là mảng không rỗng' });
    }

    const seenIds = new Set();
    for (const item of items) {
      if (!item || !isPositiveInt(item.productId) || !isPositiveInt(item.quantity)) {
        return res.status(400).json({
          message: 'Mỗi item phải có productId và quantity là số nguyên dương',
        });
      }
      if (seenIds.has(item.productId)) {
        return res.status(400).json({
          message: `Sản phẩm id=${item.productId} bị trùng lặp trong danh sách items`,
        });
      }
      seenIds.add(item.productId);
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    }

    // 2. Lấy sản phẩm từ DB theo danh sách productId
    const ids = items.map((it) => it.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: ids } },
    });

    if (products.length !== ids.length) {
      return res.status(400).json({ message: 'Có sản phẩm không tồn tại' });
    }

    const inactiveProduct = products.find((p) => !p.isActive);
    if (inactiveProduct) {
      return res.status(400).json({
        message: `Sản phẩm "${inactiveProduct.name}" đã ngừng kinh doanh`,
      });
    }

    // 3. Kiểm tra tồn kho đủ cho từng item
    const productById = new Map(products.map((p) => [p.id, p]));
    for (const item of items) {
      const product = productById.get(item.productId);
      if (product.stock < item.quantity) {
        return res.status(409).json({
          message: `Sản phẩm "${product.name}" không đủ tồn kho (còn ${product.stock}, yêu cầu ${item.quantity})`,
        });
      }
    }

    // 4. Tính total ở server, dùng giá từ DB
    const orderItemsData = items.map((item) => {
      const product = productById.get(item.productId);
      return {
        productId: item.productId,
        quantity: item.quantity,
        price: product.price,
      };
    });
    const total = orderItemsData.reduce((sum, it) => sum + it.quantity * it.price, 0);

    // 5. Tạo order + trừ stock trong cùng 1 transaction
    const order = await prisma.$transaction(async (tx) => {
      const createdOrder = await tx.order.create({
        data: {
          user: { connect: { id: userId } },
          total,
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: {
            include: {
              product: {
                select: { id: true, name: true },
              },
            },
          },
        },
      });

      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      return createdOrder;
    });

    // 6. Trả 201 cùng order vừa tạo (kèm items)
    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
