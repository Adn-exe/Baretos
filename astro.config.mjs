import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { origin } from './site-origin.mjs';

export default defineConfig({
  site: origin,
  integrations: [react()],
  markdown: { syntaxHighlight: false },
  security: {
    csp: {
      // Keep Astro's script hashes and allow layout styles used by the carousel.
      styleDirective: { resources: [{ resource: "'unsafe-inline'", kind: 'attribute' }] },
      directives: [
        "default-src 'self'",
        "base-uri 'none'",
        "object-src 'none'",
        "img-src 'self' data: blob:",
        "connect-src 'self' https://api.web3forms.com",
        "form-action 'self' https://api.web3forms.com https://web3forms.com",
        "frame-src https://maps.google.com https://www.google.com"
      ]
    }
  },
  output: 'static'
});
