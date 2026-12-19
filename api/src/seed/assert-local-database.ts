const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

export function assertLocalDatabase(env: NodeJS.ProcessEnv) {
  const host = URL.parse(env.DATABASE_URL ?? '')?.hostname ?? '';
  if (env.NODE_ENV === 'production' || !LOCAL_HOSTS.includes(host)) {
    throw new Error('Test data can only be written to a local database.');
  }
}
