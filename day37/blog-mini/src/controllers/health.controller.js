const healthService = require('../services/health.service');

async function getHealth(req, res) {
  try {
    await healthService.checkDatabase();
    return res.status(200).json({
      status: 'ok',
      db: 'connected',
    });
  } catch (_err) {
    return res.status(500).json({
      status: 'error',
      db: 'disconnected',
    });
  }
}

module.exports = {
  getHealth,
};
