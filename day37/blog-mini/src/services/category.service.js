const prisma = require('../lib/prisma');

async function createCategory(data) {
  return prisma.category.create({ data });
}

async function getAllCategories() {
  return prisma.category.findMany({
    orderBy: { name: 'asc' },
  });
}

module.exports = {
  createCategory,
  getAllCategories,
};
