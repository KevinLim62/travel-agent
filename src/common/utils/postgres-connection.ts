const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

export function parseDatabaseSslFlag(
  value: string | undefined,
): boolean | undefined {
  if (value === undefined || value === '') {
    return undefined;
  }
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }
  throw new Error('DATABASE_SSL must be true or false');
}

export function postgresUrlWithSsl(
  databaseUrl: string,
  sslOverride?: boolean,
): string {
  const url = new URL(databaseUrl);
  const sslmode = url.searchParams.get('sslmode');

  if (sslOverride === false) {
    url.searchParams.set('sslmode', 'disable');
    return url.toString();
  }

  if (sslOverride === true) {
    if (!sslmode || sslmode === 'disable') {
      url.searchParams.set('sslmode', 'require');
    }
    return url.toString();
  }

  if (!sslmode && !LOCAL_HOSTS.has(url.hostname)) {
    url.searchParams.set('sslmode', 'require');
    return url.toString();
  }

  return databaseUrl;
}
