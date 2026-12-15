import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import pg from 'pg';
import { DataSource } from 'typeorm';
import { migrations } from './migrations/index.js';

// The DataSource used to run migrations (src/database/migrate.ts), outside NestJS.
// It connects exactly like app.module.ts: DATABASE_URL on Vercel / Neon,
// otherwise the DB_* values (local Docker).

const env = process.env;

// Locally the values live in the repo-root .env. Variables already set in the
// environment win (Docker, Vercel, or DB_NAME=... typed before the command),
// the same rule @nestjs/config uses in the app.
loadEnvFile('.env');
loadEnvFile('../.env');

export const dataSource = new DataSource({
  type: 'postgres',
  // Same reason as app.module.ts: hand TypeORM the driver explicitly
  driver: pg,
  connectTimeoutMS: 10_000,
  ...(env.DATABASE_URL
    ? { url: env.DATABASE_URL }
    : {
        host: required('DB_HOST'),
        port: Number(env.DB_PORT ?? 5432),
        username: required('DB_USERNAME'),
        password: required('DB_PASSWORD'),
        database: required('DB_NAME'),
      }),
  migrations,
  // Bookkeeping table: one row per migration that has run (PascalCase like our tables)
  migrationsTableName: 'Migrations',
  // Each migration in its own transaction: if migration 3 fails, 1 and 2 stay done,
  // and 3 is rolled back completely (PostgreSQL can roll back CREATE/ALTER TABLE too)
  migrationsTransactionMode: 'each',
  logging: env.DB_LOGGING === 'true',
});

function loadEnvFile(path: string): void {
  if (!existsSync(path)) return;
  for (const [key, value] of Object.entries(parseEnv(readFileSync(path, 'utf8')))) {
    env[key] ??= value;
  }
}

function required(key: string): string {
  const value = env[key];
  if (!value) {
    throw new Error(`Missing ${key}: set DATABASE_URL, or the DB_* values in .env`);
  }
  return value;
}
