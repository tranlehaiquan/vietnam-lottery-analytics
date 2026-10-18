import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import path from 'path';
import { fileURLToPath } from 'url';
import * as schema from './schema.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const defaultDbPath = path.resolve(
  process.env.DATA_DIR || path.join(__dirname, '../../'),
  'lottery.db'
);

const databaseUrl = process.env.DATABASE_URL || `file:${defaultDbPath}`;

export const client = createClient({
  url: databaseUrl,
  authToken: process.env.TURSO_AUTH_TOKEN
});

// Configure pragmas for SQLite asynchronously
client.execute('PRAGMA journal_mode = WAL;').catch((err) => {
  console.warn('[DB] Notice on journal_mode PRAGMA:', err);
});
client.execute('PRAGMA busy_timeout = 10000;').catch((err) => {
  console.warn('[DB] Notice on busy_timeout PRAGMA:', err);
});

export const db = drizzle(client, { schema });
