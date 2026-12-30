# Baretos International | SEO report

Vercel builds use **https://baretos.vercel.app** while the site is being tested. Local builds retain the **https://www.baretos.in** default. Set SITE_URL explicitly on Vercel and redeploy when the custom domain is ready. Domain ownership, DNS, production redirects and Google indexing have not been verified.

## Verification results

| Local production page | Lighthouse SEO | Title characters | Description characters |
| --- | ---: | ---: | ---: |
| Home | 100/100 | 58 | 150 |
| About | 100/100 | 46 | 150 |
| Products | 100/100 | 54 | 154 |
| Why choose us | 100/100 | 52 | 134 |
| Contact | 100/100 | 52 | 146 |

- Lighthouse 12.8.2 ran against a local HTTP server in headless Chrome. The homepage initially scored 92 because of a generic “Learn more” link. The new label passed on retest. These are automated SEO scores only. They do not measure page speed, actual rankings or live Google indexing.
- The production build passed with zero Astro errors and warnings. All five pages and 332 local references passed the automated checks. The sitemap parsed as XML with five page URLs and twelve image entries.
- Chrome loaded all five pages at 390 and 1440 px in reduced-motion mode and at 390 px with JavaScript disabled. No page errors, failed HTTP responses or horizontal overflow were observed in those runs.
- A separate local build with VERCEL_ENV=preview and SITE_URL=https://example.org passed the domain and noindex checks. The final local build was restored to the production settings for www.baretos.in.
- No live DNS, Vercel settings, Search Console accounts, contact form delivery, analytics or external social accounts were modified.

## Page coverage

| Page | Search title | Description focus |
| --- | --- | --- |
| Home | Baretos International \| Kerala Banana Chips & Potato Chips | Kerala Nendran bananas, ridged potato chips, both brands and nine flavours |
| About | About Baretos International \| Our Kerala Roots | Company, growers and sourcing |
| Products | BanaKnows Banana Chips & Bumbee Potato Chips \| Baretos | Five banana and four potato flavours, with examples |
| Why choose us | Why Choose Baretos \| Ingredients & Quality Standards | Selection, preparation and packing |
| Contact | Contact Baretos International \| Sales & Distribution | Kannur sales team, retail, distribution and export enquiries |

All titles and descriptions are in the original HTML. The site uses Indian English. Each page has a single main heading. The homepage animation retains its tagline, with accessible context naming the company and chip ranges. The dedicated quality page uses a main heading while its homepage section retains a second-level heading. The homepage link to the company story now reads “About Baretos”.

## What changed

- **Search URLs.** Each page has an absolute canonical URL. Canonicals, Open Graph URLs, structured data, the sitemap, crawler instructions and footer website link use one configured origin. Vercel is configured for trailing slashes, matching the existing internal navigation. The build rejects insecure origins and addresses containing a path, query, credentials or fragment. [Google canonical guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) and [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json).
- **Crawling.** The generated robots.txt allows crawling and references sitemap.xml. The XML lists all five HTML pages, with 12 image entries including all nine pack images. The About artwork appears on two pages. Product URLs use the actual card IDs for navigation, with the catalogue as the indexed page. There are no invented product pages or modification dates. [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).
- **Indexing.** Production requests indexing, link following and large image previews. Vercel preview builds and builds with SITE_NOINDEX=true emit noindex, follow. These directives do not restrict access to private content. Do not promote a noindex build unchanged to production.
- **Brand identity.** A yellow and green script B monogram replaces the wide wordmark in browser tabs. Files include a scalable SVG, an ICO with 16, 32 and 48 px versions, a 96 px PNG, a 180 px Apple touch icon and 192 and 512 px manifest icons. The full Baretos wordmark remains the organization logo. [Google favicon guidance](https://developers.google.com/search/docs/appearance/favicon-in-search).
- **Link sharing.** Each page has a distinct 1200 × 630 JPEG using the original products, wordmark and site typography. Open Graph includes site name, locale, URL, type, title, description, image, dimensions, format and alternative text. X cards include title, description, large image and alternative text. See the [home](public/social/home.jpg), [about](public/social/about.jpg), [products](public/social/products.jpg), [quality](public/social/why-choose-us.jpg) and [contact](public/social/contact.jpg) cards.
- **Structured data.** JSON-LD links the organization, website and page with stable IDs. It uses company details already displayed on the site, including the founding year, address, phone, email, logo and brands. Inner pages include breadcrumb data. About, Contact and Products have specific page types. The catalogue lists all nine flavours, images and card links. There are no unverified ratings, prices, stock claims or review counts. [Google organization guidance](https://developers.google.com/search/docs/appearance/structured-data/organization).
- **Content and rendering.** The catalogue introduction now identifies the ingredients of each range separately. Its main banner gets higher loading priority. With JavaScript off, the homepage bypasses the animated loader and shows its logo, heading and range link. The interactive carousel still needs JavaScript. The full product list is server-rendered and linked from the site navigation.
- **Regression checks.** Every npm run build now runs Astro diagnostics, builds the static site and checks the resulting HTML. The audit checks sitemap coverage, image locations, robots settings, unique titles and descriptions, a single H1, canonical links, sharing metadata, JPEG dimensions, structured data parsing and IDs, catalogue item count and links, internal references, image alt attributes and manifest icon dimensions. Run npm run check:seo against an existing build with the same environment. These checks do not validate the meaning of every field or guarantee rich results.

## Before and after deployment

1. Confirm the primary hostname. When switching from the Vercel alias, set SITE_URL in the production build environment to the final HTTPS origin, such as https://baretos.in, and rebuild. The domain setting does not change the sales email. Confirm the company details and social profile links with the client.
2. Connect the chosen domain in Vercel. Configure the other hostname to redirect permanently to it, preserving paths. Check HTTPS, the root and www variants, the production Vercel alias, trailing slash behaviour and a nonexistent URL returning 404. Keep SITE_NOINDEX unset on production.
3. Check the live HTML and HTTP headers for conflicting noindex directives. Verify /robots.txt, /sitemap.xml, /favicon.ico and all five /social/ images are public, return the right content types and require no sign-in. Confirm the share previews in the actual messaging apps.
4. Verify the domain in [Google Search Console](https://search.google.com/search-console), submit sitemap.xml, and inspect the five live URLs. Check the selected canonicals and indexing status after crawling. Test the live markup using [Rich Results Test](https://search.google.com/test/rich-results) and [Schema.org Validator](https://validator.schema.org/).
5. Check live mobile performance in [PageSpeed Insights](https://pagespeed.web.dev/), especially the scroll sequence. Monitor Search Console for crawl errors, impressions, clicks and Core Web Vitals. Rankings, Google-selected snippets, favicon display and rich results remain outside the build's control.
