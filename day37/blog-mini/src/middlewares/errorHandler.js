const { Prisma } = require('@prisma/client');
const AppError = require('../utils/appError');

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} không tồn tại`,
  });
}

function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'JSON body không hợp lệ',
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = err.meta?.target ? ` (${err.meta.target})` : '';
      return res.status(409).json({
        success: false,
        message: `Dữ liệu đã tồn tại${target}`,
      });
    }

    if (err.code === 'P2003') {
      return res.status(400).json({
        success: false,
        message: 'Khóa ngoại không hợp lệ (authorId hoặc categoryId không tồn tại)',
      });
    }

    if (err.code === 'P2025') {
      const cause = err.meta?.cause ? String(err.meta.cause) : '';
      if (
        req.method === 'POST' ||
        /connect|nested|required.*not found/i.test(cause)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Bản ghi liên kết (authorId hoặc categoryId) không tồn tại',
        });
      }
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bản ghi',
      });
    }

    if (err.code === 'P2000') {
      return res.status(400).json({
        success: false,
        message: 'Giá trị vượt quá độ dài cho phép của cột',
      });
    }
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return res.status(400).json({
      success: false,
      message: 'Dữ liệu truy vấn không hợp lệ',
    });
  }

  console.error(err);
  return res.status(500).json({
    success: false,
    message: 'Lỗi hệ thống nội bộ',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
