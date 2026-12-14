import catalog from './products.json';

export const products = catalog;
export const featuredProducts = products
  .filter(product => product.showcase !== undefined)
  .sort((a, b) => a.showcase.order - b.showcase.order);
export type FeaturedProduct = (typeof featuredProducts)[number];
export type Product = (typeof products)[number];
export const packImage = (product: Product) => `/assets/${product.file}.webp`;
export const ranges = [...new Set(products.map(product => product.brand))];
// Preserve existing links to each range when using the brand spellings from the profile.
const anchors: Record<string, string> = { Bumbee: 'range-bum-bee', BanaKnows: 'range-bana-knows' };
export const rangeAnchor = (brand: string) => anchors[brand] ?? 'range-' + brand.toLowerCase().replaceAll(' ', '-');
