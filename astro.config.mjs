import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { origin } from './site-origin.mjs';

export default defineConfig({
  site: origin,
  integrations: [react()],
  output: 'static'
});
