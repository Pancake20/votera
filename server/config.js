import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dirname = path.dirname(fileURLToPath(import.meta.url));

export const ROOT = path.resolve(dirname, '..');
export const PORT = Number(process.env.PORT || 4100);
export const NODE_ENV = process.env.NODE_ENV || 'development';
export const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5200';
export const JWT_SECRET = process.env.JWT_SECRET || 'votera-development-secret-change-me';
export const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'votera123';
export const PAYMENT_WEBHOOK_SECRET = process.env.PAYMENT_WEBHOOK_SECRET || 'sandbox-secret';
export const DATABASE_URL = process.env.DATABASE_URL || '';

export const VOTE_PRICE = 5000;
export const VOTE_BUNDLES = [1, 10, 100, 500, 1000];
export const MAX_VOTES_PER_TRANSACTION = 1000;
export const MAX_GIFT_QUANTITY = 10;

export const TABLES = [
  'admins',
  'events',
  'candidates',
  'gift_tiers',
  'transactions',
  'comments',
  'banners_and_quotes',
];

export const PATHS = {
  schema: path.join(dirname, 'db', 'schema.sql'),
  dataFile: path.join(dirname, 'data', 'votera.json'),
  dataDir: path.join(dirname, 'data'),
  uploadsDir: path.join(dirname, 'uploads'),
  distDir: path.join(ROOT, 'dist'),
};
