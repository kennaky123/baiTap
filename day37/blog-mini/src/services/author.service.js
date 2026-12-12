const prisma = require('../lib/prisma');
const AppError = require('../utils/appError');

async function createAuthor(data) {
  return prisma.author.create({ data });
}

async function getAllAuthors() {
  return prisma.author.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: { posts: true },
      },
    },
  });
}

async function getAuthorById(id) {
  const author = await prisma.author.findUnique({
    where: { id },
    include: {
      posts: {
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
    },
  });

  if (!author) {
    throw new AppError(404, `Không tìm thấy tác giả với id=${id}`);
  }

  return author;
}

async function updateAuthor(id, data) {
  return prisma.author.update({
    where: { id },
    data,
  });
}

async function deleteAuthor(id) {
  return prisma.author.delete({
    where: { id },
  });
}

module.exports = {
  createAuthor,
  getAllAuthors,
  getAuthorById,
  updateAuthor,
  deleteAuthor,
};
