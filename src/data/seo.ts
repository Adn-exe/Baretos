import { products, packImage } from './catalog';

export const pages = {
  '/': { name: 'Home', type: 'WebPage', card: 'home' },
  '/about/': { name: 'About Baretos', type: 'AboutPage', card: 'about' },
  '/products/': { name: 'Products', type: 'CollectionPage', card: 'products' },
  '/why-choose-us/': { name: 'Why choose us', type: 'WebPage', card: 'why-choose-us' },
  '/contact/': { name: 'Contact', type: 'ContactPage', card: 'contact' }
} as const;

export const siteName = 'Baretos International';
export const isPreview = import.meta.env.VERCEL_ENV === 'preview' || import.meta.env.SITE_NOINDEX === 'true';

export function pageMetadata(site: URL, path: string, title: string, description: string) {
  const absolute = (url: string) => new URL(url, site).href;
  const route = path === '/' ? path : path.replace(/\/?$/, '/');
  const page = pages[route as keyof typeof pages];
  if (!page) throw new Error('Missing SEO settings for ' + route);
  const canonical = absolute(route);
  const image = absolute('/social/' + page.card + '.jpg');
  const org = absolute('/#organization');
  const web = absolute('/#website');
  const graph: object[] = [
    {
      '@type': 'Organization', '@id': org, name: siteName, alternateName: 'Baretos',
      legalName: 'Baretos International Pvt Ltd', url: site.href,
      logo: absolute('/assets/baretos.png'), foundingDate: '2025',
      email: 'sales@baretos.in', telephone: '+918138950110',
      address: {
        '@type': 'PostalAddress', streetAddress: 'KINFRA A Plot, Nadukani, Pallivayal PO',
        addressLocality: 'Taliparamba, Kannur', addressRegion: 'Kerala', postalCode: '670142', addressCountry: 'IN'
      },
      brand: ['BanaKnows', 'Bumbee', 'Puffbee'].map(name => ({ '@type': 'Brand', name }))
    },
    {
      '@type': 'WebSite', '@id': web, name: siteName, alternateName: 'Baretos',
      url: site.href, publisher: { '@id': org }, inLanguage: 'en-IN'
    },
    {
      '@type': page.type, '@id': canonical + '#page', name: title, url: canonical, description,
      isPartOf: { '@id': web }, publisher: { '@id': org }, inLanguage: 'en-IN',
      primaryImageOfPage: { '@type': 'ImageObject', url: image, width: 1200, height: 630 },
      ...(route !== '/' && { breadcrumb: { '@id': canonical + '#breadcrumbs' } }),
      ...(route === '/products/' && { mainEntity: { '@id': canonical + '#collection' } })
    }
  ];
  if (route !== '/') graph.push({
    '@type': 'BreadcrumbList', '@id': canonical + '#breadcrumbs',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: site.href },
      { '@type': 'ListItem', position: 2, name: page.name, item: canonical }
    ]
  });
  if (route === '/products/') {
    const ordered = [...products].sort((a, b) => a.brand.localeCompare(b.brand));
    graph.push({
      '@type': 'ItemList', '@id': canonical + '#collection', numberOfItems: ordered.length,
      itemListElement: ordered.map((product, i) => ({
        '@type': 'ListItem', position: i + 1, url: canonical + '#product-' + product.file,
        name: product.brand + ' ' + product.name, description: product.tastingNote, image: absolute(packImage(product))
      }))
    });
  }
  return { canonical, image, schema: { '@context': 'https://schema.org', '@graph': graph } };
}
