function positiveInteger(name: string, fallback: number) {
  const value = Number(process.env[name] || fallback);
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${name} must be a positive whole number.`);
  }
  return value;
}

/** The defaults are for local work; .env.example explains each one. */
export const readSettings = () => ({
  siteOrigin: process.env.SITE_ORIGIN || 'http://localhost:3001',
  siteAddress: process.env.SITE_ADDRESS || 'loopback',
  coversDir: process.env.COVERS_DIR || 'covers',
  signInsPerEmail: positiveInteger('SIGN_INS_PER_EMAIL', 5),
  signInsPerAddress: positiveInteger('SIGN_INS_PER_ADDRESS', 30),
  signUpsPerAddress: positiveInteger('SIGN_UPS_PER_ADDRESS', 30),
});
