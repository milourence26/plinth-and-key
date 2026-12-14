import { parseDbConfig, parseServerConfig } from '../server/src/config/env.js';
import { createPool } from '../server/src/db/pool.js';
import { createApp } from '../server/src/app.js';

let cachedApp = null;

export function getApp() {
  if (!cachedApp) {
    const dbConfig = parseDbConfig(process.env);
    const { corsOrigin } = parseServerConfig(process.env);
    const pool = createPool(dbConfig);
    cachedApp = createApp(pool, { corsOrigin });
  }
  return cachedApp;
}

export default function handler(req, res) {
  return getApp()(req, res);
}
