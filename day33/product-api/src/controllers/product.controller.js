import * as Product from '../models/product.model.js';
import ApiError from '../utils/ApiError.js';

export const listProducts = (req, res) => {
  const { page, limit, search, category, minPrice, maxPrice } =
    req.validated.query;

  let filtered = Product.findAll();

  if (search) {
    const keyword = search.toLowerCase();
    filtered = filtered.filter((item) =>
      item.name.toLowerCase().includes(keyword)
    );
  }

  if (category) {
    filtered = filtered.filter((item) => item.category === category);
  }

  if (minPrice !== undefined) {
    filtered = filtered.filter((item) => item.price >= minPrice);
  }

  if (maxPrice !== undefined) {
    filtered = filtered.filter((item) => item.price <= maxPrice);
  }

  const total = filtered.length;
  const totalPages = Math.ceil(total / limit);
  const start = (page - 1) * limit;
  const data = filtered.slice(start, start + limit);

  res.status(200).json({
    success: true,
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  });
};

export const getProductById = (req, res) => {
  const product = Product.findById(req.validated.params.id);
  if (!product) {
    throw new ApiError(404, 'Không tìm thấy sản phẩm');
  }
  res.status(200).json({
    success: true,
    data: product,
  });
};

export const createProduct = (req, res) => {
  const product = Product.create(req.validated.body);
  res.status(201).json({
    success: true,
    message: 'Tạo sản phẩm thành công',
    data: product,
  });
};

export const updateProduct = (req, res) => {
  const updated = Product.update(req.validated.params.id, req.validated.body);
  if (!updated) {
    throw new ApiError(404, 'Không tìm thấy sản phẩm');
  }
  res.status(200).json({
    success: true,
    message: 'Cập nhật sản phẩm thành công',
    data: updated,
  });
};

export const deleteProduct = (req, res) => {
  const deleted = Product.remove(req.validated.params.id);
  if (!deleted) {
    throw new ApiError(404, 'Không tìm thấy sản phẩm');
  }
  res.status(200).json({
    success: true,
    message: 'Xóa sản phẩm thành công',
    data: deleted,
  });
};
