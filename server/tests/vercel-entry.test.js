import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import handler, { getApp } from '../../api/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');

describe('Vercel deployment entrypoint & config', () => {
  it('exports a default request handler function and caches Express app instance', () => {
    expect(typeof handler).toBe('function');
    const appA = getApp();
    const appB = getApp();
    expect(appA).toBe(appB);
  });

  it('vercel.json configures client build output and /api + SPA rewrites', () => {
    const config = JSON.parse(fs.readFileSync(path.join(repoRoot, 'vercel.json'), 'utf8'));
    expect(config.outputDirectory).toBe('client/dist');
    expect(config.rewrites).toEqual([
      { source: '/api/(.*)', destination: '/api/index' },
      { source: '/(.*)', destination: '/index.html' },
    ]);
  });
});
