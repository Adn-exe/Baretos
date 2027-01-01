import catalog from './products.json';

export const products = catalog;
export type Product = (typeof products)[number];
export type FeaturedProduct = Extract<Product, { showcase: { order: number } }>;
export const featuredProducts = products
  .filter((product): product is FeaturedProduct => typeof product.showcase?.order === 'number')
  .sort((a, b) => a.showcase.order - b.showcase.order);
// The earlier, narrower Bumbee Jalapeño pack was cached as immutable for a year.
export const packImage = (product: Product) =>
  `/assets/${product.file}.webp${product.file === 'bumbee-jalapeno' ? '?v=2' : ''}`;
export const ranges = [...new Set(products.map(product => product.brand))];
// Preserve existing links to each range when using the brand spellings from the profile.
const anchors: Record<string, string> = { Bumbee: 'range-bum-bee', BanaKnows: 'range-bana-knows' };
export const rangeAnchor = (brand: string) => anchors[brand] ?? 'range-' + brand.toLowerCase().replaceAll(' ', '-');
