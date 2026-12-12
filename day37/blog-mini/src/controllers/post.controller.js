const postService = require('../services/post.service');
const AppError = require('../utils/appError');
const {
  validatePostCreate,
  validatePostUpdate,
  sanitizeFtsQuery,
  buildFtsQuery,
} = require('../utils/validate');

async function createPost(req, res) {
  const data = validatePostCreate(req.body);
  const post = await postService.createPost(data);
  res.status(201).json({
    success: true,
    data: post,
  });
}

async function getAllPosts(req, res) {
  const posts = await postService.getAllPosts();
  res.json({
    success: true,
    data: posts,
  });
}

async function getPostById(req, res) {
  const post = await postService.getPostByIdAndIncrementViews(req.parsedId);
  res.json({
    success: true,
    data: post,
  });
}

async function updatePost(req, res) {
  const data = validatePostUpdate(req.body);
  const post = await postService.updatePost(req.parsedId, data);
  res.json({
    success: true,
    data: post,
  });
}

async function togglePublishPost(req, res) {
  const post = await postService.togglePublishPost(req.parsedId);
  res.json({
    success: true,
    data: post,
  });
}

async function deletePost(req, res) {
  await postService.deletePost(req.parsedId);
  res.status(204).send();
}

async function searchPostsByTitle(req, res) {
  const { searchQuery, sort } = buildFtsQuery({
    q: req.query.q,
    mode: req.query.mode,
    exclude: req.query.exclude,
    sort: req.query.sort,
  });
  const posts = await postService.searchPostsByTitle({ searchQuery, sort });
  res.json({
    success: true,
    data: posts,
  });
}

async function searchPosts(req, res) {
  const { searchQuery, sort } = buildFtsQuery({
    q: req.query.q,
    mode: req.query.mode,
    exclude: req.query.exclude,
    sort: req.query.sort,
  });
  const posts = await postService.searchPosts({ searchQuery, sort });
  res.json({
    success: true,
    data: posts,
  });
}

async function searchPostsWithScore(req, res) {
  const cleanedQ = sanitizeFtsQuery(req.query.q);
  if (!cleanedQ || cleanedQ.length < 3) {
    throw new AppError(400, 'Từ khóa tìm kiếm (q) phải có ít nhất 3 ký tự hợp lệ');
  }
  const posts = await postService.searchPostsWithScore(cleanedQ);
  res.json({
    success: true,
    data: posts,
  });
}

async function searchPostsLike(req, res) {
  const q = String(req.query.q ?? '').trim();
  if (!q || q.length < 3) {
    throw new AppError(400, 'Từ khóa tìm kiếm (q) phải có ít nhất 3 ký tự');
  }
  const posts = await postService.searchPostsLike(q);
  res.json({
    success: true,
    data: posts,
  });
}

module.exports = {
  createPost,
  getAllPosts,
  getPostById,
  updatePost,
  togglePublishPost,
  deletePost,
  searchPostsByTitle,
  searchPosts,
  searchPostsWithScore,
  searchPostsLike,
};
