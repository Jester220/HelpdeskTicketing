const { testConnection } = require('../database');

async function checkHealth(req, res) {
  const startedAt = Date.now();
  try {
    await testConnection();
    return res.status(200).json({
      success: true,
      status: 'ok',
      service: 'helpdesk-ticketing-api',
      database: 'connected',
      latencyMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      status: 'degraded',
      service: 'helpdesk-ticketing-api',
      database: 'disconnected',
      error: error.code || error.message || 'Database connection failed',
      timestamp: new Date().toISOString(),
    });
  }
}

module.exports = {
  checkHealth,
};
