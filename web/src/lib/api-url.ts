/** The address of the API, for code that runs on the server. Read at run time, not during the build. */
export const apiUrl = () =>
  (process.env.API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
