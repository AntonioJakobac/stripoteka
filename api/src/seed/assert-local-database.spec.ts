import { assertLocalDatabase } from './assert-local-database.js';

const local = 'postgresql://user:pass@localhost:5432/db';

describe('assertLocalDatabase', () => {
  it('allows a local database', () => {
    expect(() => assertLocalDatabase({ DATABASE_URL: local })).not.toThrow();
  });

  it.each([
    ['production', { DATABASE_URL: local, NODE_ENV: 'production' }],
    ['a remote host', { DATABASE_URL: 'postgresql://u:p@db.example.com/db' }],
    ['a remote host in ?host=', { DATABASE_URL: `${local}?host=example.com` }],
    ['a missing address', {}],
  ])('refuses %s', (_name, env) => {
    expect(() => assertLocalDatabase(env)).toThrow('local database');
  });
});
