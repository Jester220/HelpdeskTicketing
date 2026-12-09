const app = require('./app');
const env = require('./config/env');
const { testConnection } = require('./database');

async function startServer() {
  try {
    await testConnection();
    console.log(`[Database] Connected to MySQL (${env.db.database} at ${env.db.host}:${env.db.port})`);
  } catch (error) {
    console.warn(
      `[Database] Initial connection failed (${error.code || error.message}). Server will still start; ensure XAMPP/MySQL is running and schema.sql is imported.`
    );
  }

  app.listen(env.port, () => {
    console.log(`[Server] Helpdesk API running at http://localhost:${env.port}`);
  });
}

startServer();
