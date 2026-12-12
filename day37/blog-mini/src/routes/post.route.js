const express = require('express');
const postController = require('../controllers/post.controller');
const validateId = require('../middlewares/validateId');

const router = express.Router();

// Các route tìm kiếm tĩnh phải đặt trước /:id
router.get('/search/title', postController.searchPostsByTitle);
router.get('/search/score', postController.searchPostsWithScore);
router.get('/search', postController.searchPosts);
router.get('/search-like', postController.searchPostsLike);

router.post('/', postController.createPost);
router.get('/', postController.getAllPosts);
router.get('/:id', validateId, postController.getPostById);
router.patch('/:id', validateId, postController.updatePost);
router.patch('/:id/publish', validateId, postController.togglePublishPost);
router.delete('/:id', validateId, postController.deletePost);

module.exports = router;
