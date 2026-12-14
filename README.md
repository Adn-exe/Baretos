# Baretos

Astro generates a static homepage for the Baretos product catalog. React handles the featured pack controls, flavour previews and collection filters. TypeScript checks the components, and Tailwind and PostCSS compile the site styles.

## Local development

Use Node.js 22.12 or later. Run `npm ci`, then `npm run dev`.

## Production

Run `npm run build` to type-check and generate the site in `dist/`. Run `npm run preview` to inspect that build locally. Publish the contents of `dist/` to a static host at the domain root.

## Content

Edit `src/data/products.json` to update flavours, ranges and backgrounds. The file field matches a WebP pack image in `public/assets/`. The first item appears first in the showcase.
