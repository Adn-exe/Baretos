// Use the public project alias, never a branch or per-deployment preview URL.
const fallback = process.env.VERCEL === '1' || process.env.VERCEL_ENV
  ? 'https://baretos.vercel.app'
  : 'https://www.baretos.in';
const site = new URL(process.env.SITE_URL || fallback);
if (site.protocol !== 'https:' || site.href !== site.origin + '/') {
  throw new Error('SITE_URL must be an HTTPS origin without a path, credentials, query or fragment.');
}

export const origin = site.origin;
