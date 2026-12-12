const express = require('express');
const authorController = require('../controllers/author.controller');
const validateId = require('../middlewares/validateId');

const router = express.Router();

router.post('/', authorController.createAuthor);
router.get('/', authorController.getAllAuthors);
router.get('/:id', validateId, authorController.getAuthorById);
router.patch('/:id', validateId, authorController.updateAuthor);
router.delete('/:id', validateId, authorController.deleteAuthor);

module.exports = router;
