import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';
import { parseDbConfig } from '../src/config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(serverRoot, '.env') });

export async function runDbSetup({ env = process.env, mysqlLib = mysql } = {}) {
  const dbConfig = parseDbConfig(env);
  const schemaSql = fs.readFileSync(path.join(serverRoot, 'sql/schema.sql'), 'utf8');
  const seedSql = fs.readFileSync(path.join(serverRoot, 'sql/seed.sql'), 'utf8');

  const safeDbName = dbConfig.database.replace(/`/g, '');

  const connection = await mysqlLib.createConnection({
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.user,
    password: dbConfig.password,
    ssl: dbConfig.ssl,
    multipleStatements: true,
  });

  try {
    try {
      await connection.query(
        `CREATE DATABASE IF NOT EXISTS \`${safeDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
      );
    } catch (err) {
      // Managed cloud MySQL instances often pre-provision the database and restrict CREATE DATABASE.
      if (err.code !== 'ER_DBACCESS_DENIED_ERROR' && err.code !== 'ER_SPECIFIC_ACCESS_DENIED_ERROR') {
        throw err;
      }
    }

    await connection.query(`USE \`${safeDbName}\`;`);
    await connection.query(schemaSql);
    await connection.query(seedSql);

    const [[counts]] = await connection.query(`
      SELECT
        (SELECT COUNT(*) FROM categories) AS categories,
        (SELECT COUNT(*) FROM products) AS products,
        (SELECT COUNT(*) FROM orders) AS orders
    `);

    return { database: safeDbName, counts };
  } finally {
    await connection.end();
  }
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  runDbSetup()
    .then(({ database, counts }) => {
      console.log(
        `Plinth & Key database "${database}" is ready (${counts.categories} categories, ${counts.products} products, ${counts.orders} orders).`
      );
    })
    .catch((err) => {
      console.error('Database setup failed:', err.message);
      if (err.code === 'ER_ACCESS_DENIED_ERROR') {
        console.error('Hint: Check DB_USER and DB_PASSWORD in server/.env.');
      } else if (err.code === 'ECONNREFUSED') {
        console.error('Hint: Make sure your MySQL server is running and DB_HOST/DB_PORT are correct.');
      }
      process.exit(1);
    });
}
