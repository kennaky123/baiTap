const authorService = require('../services/author.service');
const {
  validateAuthorCreate,
  validateAuthorUpdate,
} = require('../utils/validate');

async function createAuthor(req, res) {
  const data = validateAuthorCreate(req.body);
  const author = await authorService.createAuthor(data);
  res.status(201).json({
    success: true,
    data: author,
  });
}

async function getAllAuthors(req, res) {
  const authors = await authorService.getAllAuthors();
  res.json({
    success: true,
    data: authors,
  });
}

async function getAuthorById(req, res) {
  const author = await authorService.getAuthorById(req.parsedId);
  res.json({
    success: true,
    data: author,
  });
}

async function updateAuthor(req, res) {
  const data = validateAuthorUpdate(req.body);
  const author = await authorService.updateAuthor(req.parsedId, data);
  res.json({
    success: true,
    data: author,
  });
}

async function deleteAuthor(req, res) {
  const author = await authorService.deleteAuthor(req.parsedId);
  res.json({
    success: true,
    data: author,
  });
}

module.exports = {
  createAuthor,
  getAllAuthors,
  getAuthorById,
  updateAuthor,
  deleteAuthor,
};
