import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDbConfig } from '../src/config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..');

describe('parseDbConfig & PostgreSQL assets', () => {
  it('parses individual DB_* variables with PostgreSQL defaults', () => {
    const cfg = parseDbConfig({
      DB_USER: 'postgres',
      DB_PASSWORD: 'secret',
      DB_NAME: 'plinth_and_key',
    });
    expect(cfg).toMatchObject({
      host: '127.0.0.1',
      port: 5432,
      user: 'postgres',
      password: 'secret',
      database: 'plinth_and_key',
      ssl: undefined,
    });
  });

  it('parses Neon/Supabase DATABASE_URL or POSTGRES_URL and auto-enables TLS', () => {
    const neonCfg = parseDbConfig({
      DATABASE_URL: 'postgresql://neondb_owner:p%40ss@ep-cool.us-east-2.aws.neon.tech/neondb?sslmode=require',
    });
    expect(neonCfg).toMatchObject({
      host: 'ep-cool.us-east-2.aws.neon.tech',
      port: 5432,
      user: 'neondb_owner',
      password: 'p@ss',
      database: 'neondb',
      ssl: { rejectUnauthorized: false },
    });

    const vercelPgCfg = parseDbConfig({
      POSTGRES_URL: 'postgresql://postgres:pw@db.abc.supabase.co:5432/postgres',
    });
    expect(vercelPgCfg.ssl).toEqual({ rejectUnauthorized: false });
  });

  it('schema.sql defines all 4 PostgreSQL tables with JSONB, CHECK constraints, and integer cents', () => {
    const sql = fs.readFileSync(path.join(serverRoot, 'sql/schema.sql'), 'utf8');
    for (const table of ['categories', 'products', 'orders', 'order_items']) {
      expect(sql).toMatch(new RegExp(`CREATE TABLE IF NOT EXISTS\\s+${table}`, 'i'));
    }
    expect(sql).toMatch(/price_cents\s+INTEGER NOT NULL CHECK/i);
    expect(sql).toMatch(/specs_json\s+JSONB/i);
    expect(sql).toMatch(/TIMESTAMPTZ/i);
  });

  it('seed.sql defines 5 categories, 12 unique products, and 3 sample orders with ON CONFLICT', () => {
    const sql = fs.readFileSync(path.join(serverRoot, 'sql/seed.sql'), 'utf8');
    for (const slug of [
      'keyboards',
      'desk-lighting',
      'monitor-risers',
      'desk-mats',
      'audio-accessories',
    ]) {
      expect(sql).toContain(`'${slug}'`);
    }
    expect(sql).toContain('PK-20261210-1001');
    expect(sql).toContain('PK-20261212-1002');
    expect(sql).toContain('PK-20261214-1003');
    expect(sql).toMatch(/ON CONFLICT/i);
    const skuMatches = sql.match(/PK-[A-Z]{2,4}-\d{3}/g) || [];
    expect(new Set(skuMatches).size).toBe(12);
  });
});
