import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

const site = new URL(process.env.SITE_URL || 'https://www.baretos.in');
if (site.protocol !== 'https:' || site.href !== site.origin + '/') {
  throw new Error('SITE_URL must be an HTTPS origin without a path, credentials, query or fragment.');
}

export default defineConfig({
  site: site.origin,
  integrations: [react()],
  output: 'static'
});
