const AppError = require('./appError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_FTS_MODES = ['any', 'all', 'prefix'];
const ALLOWED_FTS_SORTS = ['relevance', 'newest'];

function parsePositiveInt(value, fieldName = 'id') {
  const str = String(value ?? '').trim();
  if (!/^\d+$/.test(str)) {
    throw new AppError(400, `${fieldName} phải là số nguyên dương hợp lệ`);
  }
  const num = Number(str);
  if (!Number.isSafeInteger(num) || num <= 0) {
    throw new AppError(400, `${fieldName} phải là số nguyên dương hợp lệ`);
  }
  return num;
}

function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
}

function slugify(text) {
  return String(text)
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function validateAuthorCreate(body) {
  if (!body || typeof body !== 'object') {
    throw new AppError(400, 'Body không hợp lệ');
  }
  const { name, email, bio } = body;

  if (typeof name !== 'string' || name.trim().length === 0) {
    throw new AppError(400, 'name là bắt buộc và không được để trống');
  }
  if (!isValidEmail(email)) {
    throw new AppError(400, 'email không đúng định dạng');
  }
  if (bio !== undefined && bio !== null && typeof bio !== 'string') {
    throw new AppError(400, 'bio phải là chuỗi hoặc null');
  }

  return {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    bio: bio === undefined ? undefined : bio === null ? null : bio.trim(),
  };
}

function validateAuthorUpdate(body) {
  if (!body || typeof body !== 'object') {
    throw new AppError(400, 'Body không hợp lệ');
  }
  const { name, bio } = body;
  const data = {};

  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length === 0) {
      throw new AppError(400, 'name phải là chuỗi không rỗng');
    }
    data.name = name.trim();
  }

  if (bio !== undefined) {
    if (bio !== null && typeof bio !== 'string') {
      throw new AppError(400, 'bio phải là chuỗi hoặc null');
    }
    data.bio = bio === null ? null : bio.trim();
  }

  if (Object.keys(data).length === 0) {
    throw new AppError(400, 'Cần cung cấp ít nhất một trường (name hoặc bio) để cập nhật');
  }

  return data;
}

function validateCategoryCreate(body) {
  if (!body || typeof body !== 'object') {
    throw new AppError(400, 'Body không hợp lệ');
  }
  const { name, slug } = body;

  if (typeof name !== 'string' || name.trim().length === 0) {
    throw new AppError(400, 'name là bắt buộc và không được để trống');
  }

  let finalSlug;
  if (slug !== undefined && slug !== null && String(slug).trim() !== '') {
    if (typeof slug !== 'string') {
      throw new AppError(400, 'slug phải là chuỗi');
    }
    finalSlug = slugify(slug);
  } else {
    finalSlug = slugify(name);
  }

  if (!finalSlug) {
    throw new AppError(400, 'Không thể tạo slug hợp lệ từ name/slug đã cung cấp');
  }

  return {
    name: name.trim(),
    slug: finalSlug,
  };
}

function validatePostCreate(body) {
  if (!body || typeof body !== 'object') {
    throw new AppError(400, 'Body không hợp lệ');
  }
  const { title, content, authorId, categoryId, published } = body;

  if (typeof title !== 'string') {
    throw new AppError(400, 'title là bắt buộc và phải là chuỗi');
  }
  const trimmedTitle = title.trim();
  if (trimmedTitle.length < 5 || trimmedTitle.length > 255) {
    throw new AppError(400, 'title phải có độ dài từ 5 đến 255 ký tự');
  }

  if (typeof content !== 'string') {
    throw new AppError(400, 'content là bắt buộc và phải là chuỗi');
  }
  const trimmedContent = content.trim();
  if (trimmedContent.length < 20) {
    throw new AppError(400, 'content phải có tối thiểu 20 ký tự');
  }

  const parsedAuthorId = parsePositiveInt(authorId, 'authorId');
  const parsedCategoryId = parsePositiveInt(categoryId, 'categoryId');

  if (published !== undefined && typeof published !== 'boolean') {
    throw new AppError(400, 'published phải là kiểu boolean');
  }

  return {
    title: trimmedTitle,
    content: trimmedContent,
    authorId: parsedAuthorId,
    categoryId: parsedCategoryId,
    ...(published !== undefined ? { published } : {}),
  };
}

function validatePostUpdate(body) {
  if (!body || typeof body !== 'object') {
    throw new AppError(400, 'Body không hợp lệ');
  }
  const { title, content, categoryId } = body;
  const data = {};

  if (title !== undefined) {
    if (typeof title !== 'string') {
      throw new AppError(400, 'title phải là chuỗi');
    }
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 5 || trimmedTitle.length > 255) {
      throw new AppError(400, 'title phải có độ dài từ 5 đến 255 ký tự');
    }
    data.title = trimmedTitle;
  }

  if (content !== undefined) {
    if (typeof content !== 'string') {
      throw new AppError(400, 'content phải là chuỗi');
    }
    const trimmedContent = content.trim();
    if (trimmedContent.length < 20) {
      throw new AppError(400, 'content phải có tối thiểu 20 ký tự');
    }
    data.content = trimmedContent;
  }

  if (categoryId !== undefined) {
    data.categoryId = parsePositiveInt(categoryId, 'categoryId');
  }

  if (Object.keys(data).length === 0) {
    throw new AppError(
      400,
      'Cần cung cấp ít nhất một trường (title, content hoặc categoryId) để cập nhật'
    );
  }

  return data;
}

function sanitizeFtsQuery(raw) {
  return String(raw ?? '')
    .replace(/[+\-<>()~*"@]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildFtsQuery({ q, mode = 'any', exclude, sort = 'relevance' }) {
  const cleanedQ = sanitizeFtsQuery(q);
  if (!cleanedQ || cleanedQ.length < 3) {
    throw new AppError(400, 'Từ khóa tìm kiếm (q) phải có ít nhất 3 ký tự hợp lệ');
  }

  const normalizedMode = String(mode || 'any').toLowerCase();
  if (!ALLOWED_FTS_MODES.includes(normalizedMode)) {
    throw new AppError(400, 'mode chỉ chấp nhận: any, all, prefix');
  }

  const normalizedSort = String(sort || 'relevance').toLowerCase();
  if (!ALLOWED_FTS_SORTS.includes(normalizedSort)) {
    throw new AppError(400, 'sort chỉ chấp nhận: relevance, newest');
  }

  const tokens = cleanedQ.split(' ').filter(Boolean);
  let searchTokens;
  if (normalizedMode === 'all') {
    searchTokens = tokens.map((t) => `+${t}`);
  } else if (normalizedMode === 'prefix') {
    searchTokens = tokens.map((t) => `${t}*`);
  } else {
    searchTokens = tokens;
  }

  const cleanedExclude = exclude ? sanitizeFtsQuery(exclude) : '';
  if (cleanedExclude) {
    const excludeTokens = cleanedExclude.split(' ').filter(Boolean);
    searchTokens = searchTokens.concat(excludeTokens.map((t) => `-${t}`));
  }

  return {
    cleanedQ,
    mode: normalizedMode,
    sort: normalizedSort,
    searchQuery: searchTokens.join(' '),
  };
}

module.exports = {
  parsePositiveInt,
  isValidEmail,
  slugify,
  validateAuthorCreate,
  validateAuthorUpdate,
  validateCategoryCreate,
  validatePostCreate,
  validatePostUpdate,
  sanitizeFtsQuery,
  buildFtsQuery,
};
