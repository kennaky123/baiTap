import ApiError from '../utils/ApiError.js';

const validate = (schemas) => (req, res, next) => {
  const errors = [];
  req.validated = {};

  for (const key of ['params', 'query', 'body']) {
    if (!schemas[key]) continue;

    const result = schemas[key].safeParse(req[key] ?? {});
    if (result.success) {
      req.validated[key] = result.data;
      continue;
    }

    for (const issue of result.error.issues) {
      const field =
        issue.path.length > 0
          ? issue.path.join('.')
          : issue.code === 'unrecognized_keys' && Array.isArray(issue.keys)
            ? issue.keys.join(', ')
            : '';

      const message =
        issue.code === 'unrecognized_keys'
          ? 'Trường không hợp lệ'
          : issue.message;

      errors.push({
        location: key,
        field,
        message,
      });
    }
  }

  if (errors.length > 0) {
    return next(new ApiError(400, 'Dữ liệu không hợp lệ', errors));
  }

  next();
};

export default validate;
