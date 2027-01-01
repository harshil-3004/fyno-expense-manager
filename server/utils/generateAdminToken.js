const jwt = require('jsonwebtoken');
const config = require('../config');

/**
 * Generate JWT for admin — includes isAdmin flag to distinguish
 * from user tokens at the middleware level.
 */
const generateAdminToken = (id) => {
  return jwt.sign({ id, isAdmin: true }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
};

module.exports = generateAdminToken;
