const { parsePositiveInt } = require('../utils/validate');

function validateId(req, res, next) {
  req.parsedId = parsePositiveInt(req.params.id, 'id');
  next();
}

module.exports = validateId;
