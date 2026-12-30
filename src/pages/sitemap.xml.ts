import type { APIRoute } from 'astro';
import { pages } from '../data/seo';
import { packImage, products } from '../data/catalog';

const pageImages: Record<string, string[]> = {
  '/': ['/assets/profile/baretos-collection.webp'],
  '/about/': ['/assets/profile/baretos-collection.webp'],
  '/products/': products.map(packImage),
  '/why-choose-us/': ['/assets/profile/kerala-harvest.webp']
};

export const GET: APIRoute = ({ site }) => {
  const entries = Object.keys(pages).map(path => {
    const images = (pageImages[path] ?? []).map(src =>
      `    <image:image><image:loc>${new URL(src, site)}</image:loc></image:image>`
    );
    return ['  <url>', `    <loc>${new URL(path, site)}</loc>`, ...images, '  </url>'].join('\n');
  });
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.join('\n')}
</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
