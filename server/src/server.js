import { env } from './config/env.js';
import { connectDb, disconnectDb } from './lib/db.js';
import { createApp } from './app.js';
import { dbCollections, dbIndexes } from './routes/index.js';

async function main() {
  await connectDb(dbCollections, dbIndexes);

  const server = createApp().listen(env.port, env.host, () => {
    console.log(`Daily Life Hub API listening on http://${env.host}:${env.port}`);
  });

  const shutdown = () => {
    server.close(() => disconnectDb().finally(() => process.exit(0)));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
