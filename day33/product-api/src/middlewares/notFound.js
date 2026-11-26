import ApiError from '../utils/ApiError.js';

const notFound = (req, res, next) => {
  next(new ApiError(404, `Không tìm thấy đường dẫn ${req.originalUrl}`));
};

export default notFound;
