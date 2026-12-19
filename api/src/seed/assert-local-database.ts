const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

export function assertLocalDatabase(env: NodeJS.ProcessEnv) {
  const url = URL.parse(env.DATABASE_URL ?? '');
  const isLocal =
    url !== null &&
    LOCAL_HOSTS.includes(url.hostname) &&
    // The database driver prefers ?host= over the host in the address.
    !url.searchParams.has('host');
  if (env.NODE_ENV === 'production' || !isLocal) {
    throw new Error('Test data can only be written to a local database.');
  }
}
