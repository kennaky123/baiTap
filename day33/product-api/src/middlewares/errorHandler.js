const errorHandler = (err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Body không phải JSON hợp lệ',
    });
  }

  const statusCode = err.statusCode || 500;

  if (statusCode >= 500) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: 'Lỗi máy chủ',
    });
  }

  const payload = {
    success: false,
    message: err.message,
  };

  if (err.errors !== undefined) {
    payload.errors = err.errors;
  }

  return res.status(statusCode).json(payload);
};

export default errorHandler;
