const categoryService = require('../services/category.service');
const { validateCategoryCreate } = require('../utils/validate');

async function createCategory(req, res) {
  const data = validateCategoryCreate(req.body);
  const category = await categoryService.createCategory(data);
  res.status(201).json({
    success: true,
    data: category,
  });
}

async function getAllCategories(req, res) {
  const categories = await categoryService.getAllCategories();
  res.json({
    success: true,
    data: categories,
  });
}

module.exports = {
  createCategory,
  getAllCategories,
};
