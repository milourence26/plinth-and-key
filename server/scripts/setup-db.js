import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { Client } from 'pg';
import { parseDbConfig } from '../src/config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(serverRoot, '.env') });

export async function runDbSetup({ env = process.env, ClientClass = Client } = {}) {
  const dbConfig = parseDbConfig(env);
  const schemaSql = fs.readFileSync(path.join(serverRoot, 'sql/schema.sql'), 'utf8');
  const seedSql = fs.readFileSync(path.join(serverRoot, 'sql/seed.sql'), 'utf8');

  const clientOptions = dbConfig.connectionString
    ? { connectionString: dbConfig.connectionString, ssl: dbConfig.ssl }
    : {
        host: dbConfig.host,
        port: dbConfig.port,
        user: dbConfig.user,
        password: dbConfig.password,
        database: dbConfig.database,
        ssl: dbConfig.ssl,
      };

  const client = new ClientClass(clientOptions);
  await client.connect();

  try {
    await client.query(schemaSql);
    await client.query(seedSql);

    const { rows } = await client.query(`
      SELECT
        (SELECT COUNT(*)::int FROM categories) AS categories,
        (SELECT COUNT(*)::int FROM products) AS products,
        (SELECT COUNT(*)::int FROM orders) AS orders
    `);

    return { database: dbConfig.database, counts: rows[0] };
  } finally {
    await client.end();
  }
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  runDbSetup()
    .then(({ database, counts }) => {
      console.log(
        `Plinth & Key PostgreSQL database "${database}" is ready (${counts.categories} categories, ${counts.products} products, ${counts.orders} orders).`
      );
    })
    .catch((err) => {
      console.error('Database setup failed:', err.message);
      if (err.code === '28P01') {
        console.error('Hint: Check your PostgreSQL credentials in DATABASE_URL or server/.env.');
      } else if (err.code === 'ECONNREFUSED') {
        console.error('Hint: Make sure PostgreSQL is running or set DATABASE_URL to your Neon/Supabase connection string.');
      }
      process.exit(1);
    });
}
