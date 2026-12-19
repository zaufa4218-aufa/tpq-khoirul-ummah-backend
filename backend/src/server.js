import app from './app.js';
import { pool, testConnection } from './config/database.js';
import env from './config/env.js';

async function startServer() {
  try {
    await testConnection();
    console.log(`[DB] Terhubung ke MySQL (${env.db.host}:${env.db.port}/${env.db.name}).`);
  } catch (error) {
    console.warn(`[DB] Peringatan: Koneksi awal ke MySQL gagal (${error.code || error.message}).`);
  }

  const server = app.listen(env.port, () => {
    console.log(`[API] Server PPDB TPQ Khoirul Ummah berjalan di http://localhost:${env.port} (${env.nodeEnv}).`);
  });

  const shutdown = async (signal) => {
    console.log(`[API] Menerima sinyal ${signal}, menutup server...`);
    server.close(async () => {
      try {
        await pool.end();
        console.log('[DB] Connection pool ditutup.');
      } catch (error) {
        console.error('[DB] Gagal menutup connection pool:', error.message);
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
