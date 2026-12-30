import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { parse } from 'parse5';
import sharp from 'sharp';
import { origin } from '../site-origin.mjs';
const preview = process.env.VERCEL_ENV === 'preview' || process.env.SITE_NOINDEX === 'true';
const read = path => readFileSync('dist/' + path, 'utf8');
const sitemap = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
for (const [, url] of read('sitemap.xml').matchAll(/<image:loc>([^<]+)<\/image:loc>/g)) {
  const image = new URL(url);
  assert.equal(image.origin, origin);
  assert(existsSync('dist' + image.pathname), url);
}
const files = readdirSync('dist', { recursive: true }).filter(f => /(^|\/)index\.html$/.test(f));
assert.deepEqual(sitemap.sort(), files.map(f => origin + '/' + f.slice(0, -10)).sort(), 'Sitemap must match built pages');
assert(read('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'));
const pages = new Map();
const titles = new Set(), descriptions = new Set(), images = new Set();
function* walk(node) {
  if (node.tagName) yield { tag: node.tagName, text: node.childNodes[0]?.value, ...Object.fromEntries(node.attrs.map(a => [a.name, a.value])) };
  for (const child of node.childNodes ?? []) yield* walk(child);
}
for (const url of sitemap) {
  const nodes = [...walk(parse(read(new URL(url).pathname.slice(1) + 'index.html')))];
  pages.set(url, nodes);
  const one = (tag, test = () => true) => {
    const found = nodes.filter(n => n.tag === tag && test(n));
    assert.equal(found.length, 1, url + ' expected one ' + tag + ' ' + test);
    return found[0];
  };
  const meta = key => one('meta', n => (n.property || n.name) === key).content;
  const title = one('title').text, description = meta('description');
  assert(title && description && !titles.has(title) && !descriptions.has(description), url + ' missing or duplicated metadata');
  titles.add(title);
  descriptions.add(description);
  one('h1');
  assert.equal(one('link', n => n.rel === 'canonical').href, url);
  assert.equal(meta('robots').includes('noindex'), preview, url + ' incorrect indexing policy');
  assert.equal(meta('og:url'), url);
  const image = meta('og:image');
  assert(image.startsWith(origin + '/social/') && !images.has(image));
  images.add(image);
  const { width, height, format } = await sharp('dist' + new URL(image).pathname).metadata();
  assert.deepEqual([width, height, format], [1200, 630, 'jpeg']);
  for (const prefix of ['og:', 'twitter:']) {
    assert.equal(meta(prefix + 'title'), title);
    assert.equal(meta(prefix + 'description'), description);
    assert.equal(meta(prefix + 'image'), image);
    assert(meta(prefix + 'image:alt'));
  }
  const graph = JSON.parse(one('script', n => n.type === 'application/ld+json').text)['@graph'];
  for (const ref of JSON.stringify(graph).matchAll(/https:\/\/[^"]+/g)) {
    const host = new URL(ref[0]).origin;
    assert(host === origin || host === 'https://schema.org', url + ' unexpected schema origin ' + host);
  }
  assert(graph.some(n => n['@id'] === url + '#page' && n.url === url));
  assert(graph.some(n => n['@id'] === origin + '/#organization'));
  if (url.endsWith('/products/')) {
    const items = graph.find(n => n['@type'] === 'ItemList').itemListElement;
    assert.equal(items.length, nodes.filter(n => n.tag === 'article' && n.id?.startsWith('product-')).length);
    for (const item of items) {
      assert(nodes.some(n => url + '#' + n.id === item.url), item.url);
      assert(existsSync('dist' + new URL(item.image).pathname), item.image);
    }
  }
  console.log(url, 'title:', title.length, 'description:', description.length);
}
let count = 0;
for (const [url, nodes] of pages) {
  for (const n of nodes) {
    if (n.tag === 'img') assert('alt' in n, url + ' missing alt: ' + n.src);
    const ref = n.src || n.href;
    if (!ref) continue;
    const target = new URL(ref, url);
    if (target.origin !== origin) continue;
    const page = pages.get(origin + target.pathname);
    if (page && target.hash) assert(page.some(el => el.id === decodeURIComponent(target.hash.slice(1))), url + ' broken anchor: ' + ref);
    if (!page) assert(existsSync('dist' + target.pathname), url + ' broken link: ' + ref);
    count++;
  }
}
for (const icon of JSON.parse(read('site.webmanifest')).icons) {
  const { width, height } = await sharp('dist' + icon.src).metadata();
  assert.equal(width + 'x' + height, icon.sizes);
}
console.log('SEO checks passed for', pages.size, 'pages and', count, 'local references.', preview ? 'NOINDEX' : 'INDEX');
