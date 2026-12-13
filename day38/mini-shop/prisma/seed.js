const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

async function main() {
  // Xoá dữ liệu cũ theo thứ tự con trước cha để chạy lại nhiều lần không lỗi
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  // Reset bộ đếm AUTOINCREMENT của SQLite để ID bắt đầu lại từ 1
  await prisma.$executeRawUnsafe(
    "DELETE FROM sqlite_sequence WHERE name IN ('OrderItem', 'Order', 'Product', 'Category', 'User')"
  );

  // 1. Tạo 3 danh mục
  await prisma.category.createMany({
    data: [
      { name: 'Điện thoại' },
      { name: 'Laptop' },
      { name: 'Phụ kiện' },
    ],
  });

  const categories = await prisma.category.findMany();
  const catByName = Object.fromEntries(categories.map((c) => [c.name, c.id]));

  // 2. Tạo 10 sản phẩm với giá và tồn kho khác nhau
  await prisma.product.createMany({
    data: [
      {
        name: 'iPhone 16 Pro',
        price: 25000000,
        stock: 15,
        isActive: true,
        categoryId: catByName['Điện thoại'],
      },
      {
        name: 'Samsung Galaxy S24',
        price: 18500000,
        stock: 10,
        isActive: true,
        categoryId: catByName['Điện thoại'],
      },
      {
        name: 'Xiaomi Redmi Note 13',
        price: 4500000,
        stock: 25,
        isActive: true,
        categoryId: catByName['Điện thoại'],
      },
      {
        name: 'Nokia C21 (Ngừng bán)',
        price: 2200000,
        stock: 5,
        isActive: false,
        categoryId: catByName['Điện thoại'],
      },
      {
        name: 'MacBook Air M3',
        price: 27900000,
        stock: 8,
        isActive: true,
        categoryId: catByName['Laptop'],
      },
      {
        name: 'Dell XPS 13',
        price: 31500000,
        stock: 3,
        isActive: true,
        categoryId: catByName['Laptop'],
      },
      {
        name: 'Asus Vivobook 15',
        price: 14200000,
        stock: 12,
        isActive: true,
        categoryId: catByName['Laptop'],
      },
      {
        name: 'Tai nghe AirPods Pro 2',
        price: 5800000,
        stock: 20,
        isActive: true,
        categoryId: catByName['Phụ kiện'],
      },
      {
        name: 'Sạc nhanh Anker 65W',
        price: 750000,
        stock: 40,
        isActive: true,
        categoryId: catByName['Phụ kiện'],
      },
      {
        name: 'Ốp lưng MagSafe',
        price: 350000,
        stock: 50,
        isActive: true,
        categoryId: catByName['Phụ kiện'],
      },
    ],
  });

  const products = await prisma.product.findMany();
  const prodByName = Object.fromEntries(products.map((p) => [p.name, p]));

  // 3. Tạo 4 người dùng
  await prisma.user.createMany({
    data: [
      { name: 'Nguyễn Văn An', email: 'an@example.com' },
      { name: 'Trần Thị Bình', email: 'binh@example.com' },
      { name: 'Lê Minh Chi', email: 'chi@example.com' },
      { name: 'Phạm Quốc Dũng', email: 'dung@example.com' },
    ],
  });

  const users = await prisma.user.findMany();
  const userByEmail = Object.fromEntries(users.map((u) => [u.email, u.id]));

  // 4. Tạo 8 đơn hàng (mỗi đơn 1-3 sản phẩm, đủ 3 trạng thái, có đơn > 7 ngày)
  const orderSpecs = [
    {
      userId: userByEmail['an@example.com'],
      status: 'PAID',
      createdAt: daysAgo(12),
      items: [
        { product: prodByName['iPhone 16 Pro'], quantity: 1 },
        { product: prodByName['Ốp lưng MagSafe'], quantity: 2 },
      ],
    },
    {
      userId: userByEmail['an@example.com'],
      status: 'PAID',
      createdAt: daysAgo(5),
      items: [
        { product: prodByName['Tai nghe AirPods Pro 2'], quantity: 2 },
        { product: prodByName['Sạc nhanh Anker 65W'], quantity: 1 },
      ],
    },
    {
      userId: userByEmail['an@example.com'],
      status: 'PENDING',
      createdAt: daysAgo(10), // cũ hơn 7 ngày -> sẽ bị cancel-expired
      items: [
        { product: prodByName['Xiaomi Redmi Note 13'], quantity: 1 },
      ],
    },
    {
      userId: userByEmail['binh@example.com'],
      status: 'PAID',
      createdAt: daysAgo(9),
      items: [
        { product: prodByName['MacBook Air M3'], quantity: 1 },
        { product: prodByName['Sạc nhanh Anker 65W'], quantity: 2 },
        { product: prodByName['Ốp lưng MagSafe'], quantity: 1 },
      ],
    },
    {
      userId: userByEmail['binh@example.com'],
      status: 'PENDING',
      createdAt: daysAgo(1), // mới tạo 1 ngày -> không bị cancel-expired
      items: [
        { product: prodByName['Samsung Galaxy S24'], quantity: 1 },
        { product: prodByName['Tai nghe AirPods Pro 2'], quantity: 1 },
      ],
    },
    {
      userId: userByEmail['chi@example.com'],
      status: 'PAID',
      createdAt: daysAgo(3),
      items: [
        { product: prodByName['Asus Vivobook 15'], quantity: 1 },
        { product: prodByName['Xiaomi Redmi Note 13'], quantity: 2 },
      ],
    },
    {
      userId: userByEmail['chi@example.com'],
      status: 'CANCELLED',
      createdAt: daysAgo(14),
      items: [
        { product: prodByName['Dell XPS 13'], quantity: 1 },
      ],
    },
    {
      userId: userByEmail['dung@example.com'],
      status: 'PENDING',
      createdAt: daysAgo(15), // cũ hơn 7 ngày -> sẽ bị cancel-expired
      items: [
        { product: prodByName['Sạc nhanh Anker 65W'], quantity: 3 },
        { product: prodByName['Ốp lưng MagSafe'], quantity: 2 },
      ],
    },
  ];

  for (const spec of orderSpecs) {
    const itemsData = spec.items.map((it) => ({
      productId: it.product.id,
      quantity: it.quantity,
      price: it.product.price,
    }));
    const total = itemsData.reduce((sum, it) => sum + it.quantity * it.price, 0);

    await prisma.order.create({
      data: {
        user: { connect: { id: spec.userId } },
        status: spec.status,
        total,
        createdAt: spec.createdAt,
        items: {
          create: itemsData,
        },
      },
    });
  }

  console.log('Seed dữ liệu thành công: 3 category, 10 product, 4 user, 8 order.');
}

main()
  .catch((err) => {
    console.error('Seed thất bại:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
