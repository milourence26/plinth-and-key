import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { parseDbConfig, parseServerConfig } from './config/env.js';
import { createPool } from './db/pool.js';
import { createApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const dbConfig = parseDbConfig(process.env);
const { port, corsOrigin } = parseServerConfig(process.env);
const pool = createPool(dbConfig);
const app = createApp(pool, { corsOrigin });

const server = app.listen(port, () => {
  console.log(`Plinth & Key API listening on http://localhost:${port}`);
});

async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
