export function parseDbConfig(env = process.env) {
  const sslEnv = String(env.DB_SSL || '').toLowerCase();
  const sslExplicitTrue = sslEnv === 'true';
  const sslExplicitFalse = sslEnv === 'false';

  const rawUrl = (env.DATABASE_URL || env.POSTGRES_URL || '').trim();
  if (rawUrl !== '') {
    const parsed = new URL(rawUrl);
    const sslMode = (parsed.searchParams.get('sslmode') || '').toLowerCase();
    const isManagedCloudHost =
      parsed.hostname.endsWith('.neon.tech') ||
      parsed.hostname.endsWith('.supabase.co') ||
      parsed.hostname.endsWith('.supabase.com');

    const urlRequiresSsl =
      parsed.searchParams.get('ssl') === 'true' ||
      sslMode === 'require' ||
      sslMode === 'verify-ca' ||
      sslMode === 'verify-full' ||
      isManagedCloudHost;

    const useSsl = sslExplicitFalse ? false : sslExplicitTrue || urlRequiresSsl;

    return {
      connectionString: rawUrl,
      host: parsed.hostname || '127.0.0.1',
      port: parsed.port ? Number(parsed.port) : 5432,
      user: decodeURIComponent(parsed.username || 'postgres'),
      password: decodeURIComponent(parsed.password || ''),
      database: parsed.pathname.replace(/^\//, '') || 'postgres',
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    };
  }

  return {
    host: env.DB_HOST || '127.0.0.1',
    port: env.DB_PORT ? Number(env.DB_PORT) : 5432,
    user: env.DB_USER || 'postgres',
    password: env.DB_PASSWORD ?? '',
    database: env.DB_NAME || 'plinth_and_key',
    ssl: sslExplicitTrue ? { rejectUnauthorized: false } : undefined,
  };
}

export function parseServerConfig(env = process.env) {
  return {
    port: env.PORT ? Number(env.PORT) : 4000,
    corsOrigin: env.CORS_ORIGIN || 'http://localhost:5173',
  };
}
