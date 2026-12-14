export function parseDbConfig(env = process.env) {
  const sslEnabled = String(env.DB_SSL || '').toLowerCase() === 'true';

  if (env.DATABASE_URL && env.DATABASE_URL.trim() !== '') {
    const parsed = new URL(env.DATABASE_URL.trim());
    const sslMode = (
      parsed.searchParams.get('sslmode') ||
      parsed.searchParams.get('ssl-mode') ||
      ''
    ).toLowerCase();
    const urlSsl =
      parsed.searchParams.get('ssl') === 'true' ||
      sslMode === 'required' ||
      sslMode === 'verify_ca' ||
      sslMode === 'verify_identity';

    return {
      host: parsed.hostname || '127.0.0.1',
      port: parsed.port ? Number(parsed.port) : 3306,
      user: decodeURIComponent(parsed.username || 'root'),
      password: decodeURIComponent(parsed.password || ''),
      database: parsed.pathname.replace(/^\//, '') || 'plinth_and_key',
      ssl: sslEnabled || urlSsl ? { rejectUnauthorized: true } : undefined,
    };
  }

  return {
    host: env.DB_HOST || '127.0.0.1',
    port: env.DB_PORT ? Number(env.DB_PORT) : 3306,
    user: env.DB_USER || 'root',
    password: env.DB_PASSWORD ?? '',
    database: env.DB_NAME || 'plinth_and_key',
    ssl: sslEnabled ? { rejectUnauthorized: true } : undefined,
  };
}

export function parseServerConfig(env = process.env) {
  return {
    port: env.PORT ? Number(env.PORT) : 4000,
    corsOrigin: env.CORS_ORIGIN || 'http://localhost:5173',
  };
}
