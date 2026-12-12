const prisma = require('../lib/prisma');
const AppError = require('../utils/appError');

const postInclude = {
  author: {
    select: {
      id: true,
      name: true,
    },
  },
  category: {
    select: {
      id: true,
      name: true,
    },
  },
};

async function createPost({ title, content, authorId, categoryId, published }) {
  return prisma.post.create({
    data: {
      title,
      content,
      ...(published !== undefined ? { published } : {}),
      author: { connect: { id: authorId } },
      category: { connect: { id: categoryId } },
    },
    include: postInclude,
  });
}

async function getAllPosts() {
  return prisma.post.findMany({
    orderBy: { createdAt: 'desc' },
    include: postInclude,
  });
}

async function getPostByIdAndIncrementViews(id) {
  return prisma.post.update({
    where: { id },
    data: {
      views: { increment: 1 },
    },
    include: postInclude,
  });
}

async function updatePost(id, { title, content, categoryId }) {
  const data = {};
  if (title !== undefined) data.title = title;
  if (content !== undefined) data.content = content;
  if (categoryId !== undefined) {
    data.category = { connect: { id: categoryId } };
  }

  return prisma.post.update({
    where: { id },
    data,
    include: postInclude,
  });
}

async function togglePublishPost(id) {
  const existing = await prisma.post.findUnique({
    where: { id },
    select: { id: true, published: true },
  });

  if (!existing) {
    throw new AppError(404, `Không tìm thấy bài viết với id=${id}`);
  }

  return prisma.post.update({
    where: { id },
    data: { published: !existing.published },
    include: postInclude,
  });
}

async function deletePost(id) {
  return prisma.post.delete({
    where: { id },
  });
}

async function searchPostsByTitle({ searchQuery, sort }) {
  const orderBy =
    sort === 'newest'
      ? { createdAt: 'desc' }
      : {
          _relevance: {
            fields: ['title'],
            search: searchQuery,
            sort: 'desc',
          },
        };

  return prisma.post.findMany({
    where: {
      title: { search: searchQuery },
    },
    orderBy,
    include: postInclude,
  });
}

async function searchPosts({ searchQuery, sort }) {
  const orderBy =
    sort === 'newest'
      ? { createdAt: 'desc' }
      : {
          _relevance: {
            fields: ['title', 'content'],
            search: searchQuery,
            sort: 'desc',
          },
        };

  return prisma.post.findMany({
    where: {
      OR: [
        { title: { search: searchQuery } },
        { content: { search: searchQuery } },
      ],
    },
    orderBy,
    include: postInclude,
  });
}

async function searchPostsWithScore(cleanedQ) {
  const rows = await prisma.$queryRaw`
    SELECT id, title,
           MATCH(title, content) AGAINST(${cleanedQ} IN NATURAL LANGUAGE MODE) AS score
    FROM Post
    WHERE MATCH(title, content) AGAINST(${cleanedQ} IN NATURAL LANGUAGE MODE)
    ORDER BY score DESC
    LIMIT 10
  `;

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    score: Number(Number(row.score).toFixed(4)),
  }));
}

async function searchPostsLike(q) {
  return prisma.post.findMany({
    where: {
      OR: [
        { title: { contains: q } },
        { content: { contains: q } },
      ],
    },
    orderBy: { createdAt: 'desc' },
    include: postInclude,
  });
}

module.exports = {
  createPost,
  getAllPosts,
  getPostByIdAndIncrementViews,
  updatePost,
  togglePublishPost,
  deletePost,
  searchPostsByTitle,
  searchPosts,
  searchPostsWithScore,
  searchPostsLike,
};
