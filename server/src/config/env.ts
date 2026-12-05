import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** All server configuration, read once from the environment (server/.env). */
export const env = {
  port: Number(process.env.PORT) || 4000,
  host: process.env.HOST || '0.0.0.0', // reachable from a phone on the same Wi-Fi
  mongodbUri: process.env.MONGODB_URI || '',
  mongodbDb: process.env.MONGODB_DB || 'daily_life_hub',
  // Web OAuth client id(s) accepted for "Continue with Google" (comma separated).
  googleClientIds: (process.env.GOOGLE_CLIENT_IDS || '').split(',').map((s) => s.trim()).filter(Boolean),
  dataDir: path.resolve(rootDir, process.env.DATA_DIR || 'data'),
};
