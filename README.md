# Baretos

Astro generates a static homepage for the Baretos product catalog. React handles the featured pack controls, flavour previews and collection filters. TypeScript checks the components, and Tailwind and PostCSS compile the site styles.

## Local development

Use Node.js 22.23.4 or later. Run `npm ci`, then `npm run dev`.

## Production

Run `npm run build` to type-check and generate the site in `dist/`. Run `npm run preview` to inspect that build locally. Publish the contents of `dist/` to a static host at the domain root.

## Content

Edit `src/data/products.json` to update flavours, ranges and backgrounds. The file field matches a WebP pack image in `public/assets/`. The first item appears first in the showcase.

## Search and social previews

Vercel builds default to `https://baretos.vercel.app` for public testing. Local and other builds default to `https://www.baretos.in`. To simulate the live alias locally, use `VERCEL=1 npm run build`. On custom domain launch, set `SITE_URL=https://www.baretos.in` (or the chosen HTTPS origin) in Vercel Production and redeploy. The explicit override takes priority on all hosts. Keep the domain root free of subpaths. Redirect alternative hostnames to the chosen one in your host's domain settings.

Vercel previews and builds with `SITE_NOINDEX=true` use noindex. Leave this variable unset on production. To run staging and production builds, respectively, from a shell:

```sh
SITE_URL=https://example.org SITE_NOINDEX=true npm run build
npm run build
```

The build runs `scripts/check-seo.mjs`. To recheck existing output, use `npm run check:seo` with the same build environment. Page metadata lives in the page frontmatter, the shared layout and `src/data/seo.ts`. When adding a public page, register the path and a unique 1200 × 630 JPEG in `public/social/`. See [the SEO report](SEO-REPORT.md) for deployment checks.

## Contact enquiries

Copy `.env.example` to `.env` if needed. Set `PUBLIC_WEB3FORMS_ACCESS_KEY` to the Web3Forms form access key and restart the development server. Only use the public form key here. The static contact page includes it in the browser's HTML.

Set the same variable in Vercel's Production environment and redeploy. Local environment files are ignored by Git. Use a separate test key in Preview if desired. Without a key the form is disabled and displays the sales email. After configuration, send a test enquiry and confirm receipt in the inbox associated with the key.
