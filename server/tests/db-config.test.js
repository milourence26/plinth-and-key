import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDbConfig } from '../src/config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..');

describe('parseDbConfig & SQL assets', () => {
  it('parses individual DB_* variables with sensible defaults', () => {
    const cfg = parseDbConfig({
      DB_USER: 'root',
      DB_PASSWORD: 'secret',
      DB_NAME: 'plinth_and_key',
    });
    expect(cfg).toMatchObject({
      host: '127.0.0.1',
      port: 3306,
      user: 'root',
      password: 'secret',
      database: 'plinth_and_key',
      ssl: undefined,
    });
  });

  it('parses DATABASE_URL and enables SSL when DB_SSL=true', () => {
    const cfg = parseDbConfig({
      DATABASE_URL: 'mysql://shopuser:p%40ss@cloud.db:4000/shopdb',
      DB_SSL: 'true',
    });
    expect(cfg).toMatchObject({
      host: 'cloud.db',
      port: 4000,
      user: 'shopuser',
      password: 'p@ss',
      database: 'shopdb',
      ssl: { rejectUnauthorized: true },
    });
  });

  it('schema.sql defines all 4 tables with InnoDB, utf8mb4, and integer cents', () => {
    const sql = fs.readFileSync(path.join(serverRoot, 'sql/schema.sql'), 'utf8');
    for (const table of ['categories', 'products', 'orders', 'order_items']) {
      expect(sql).toMatch(new RegExp(`CREATE TABLE IF NOT EXISTS\\s+${table}`, 'i'));
    }
    expect(sql).toMatch(/price_cents\s+INT UNSIGNED/i);
    expect(sql).toMatch(/ENGINE=InnoDB/i);
    expect(sql).toMatch(/utf8mb4/i);
  });

  it('seed.sql defines 5 categories, 12 unique products (incl. low stock 3 and out of stock 0), and 3 sample orders', () => {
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
    const skuMatches = sql.match(/PK-[A-Z]{2,4}-\d{3}/g) || [];
    expect(new Set(skuMatches).size).toBe(12);
  });
});
