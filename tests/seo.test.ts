import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

interface RouteEntry {
  path: string;
  title: string;
  description: string;
  changefreq?: string;
  priority?: string;
  noindex?: boolean;
}

interface RedirectEntry { from: string; to: string }
interface SeoCatalog { routes: RouteEntry[]; redirects: RedirectEntry[] }

const root = process.cwd();
const catalog = JSON.parse(
  await readFile(join(root, 'src/seo/route-meta.json'), 'utf8'),
) as SeoCatalog;

const routePaths = new Set(catalog.routes.map((route) => route.path));

test('every fixed route has useful, unique SEO metadata', () => {
  assert.equal(routePaths.size, catalog.routes.length, 'route paths must be unique');

  const indexableDescriptions = new Set<string>();
  for (const route of catalog.routes) {
    assert.match(route.path, /^\/(?:[^/]+(?:\/[^/]+)*)?$/, `${route.path} must be a normalized path`);
    assert.ok(route.title.length >= 15 && route.title.length <= 65, `${route.path} title is ${route.title.length} characters`);
    assert.ok(route.description.length >= 80 && route.description.length <= 165, `${route.path} description is ${route.description.length} characters`);

    if (!route.noindex) {
      assert.ok(route.description.length >= 110, `${route.path} indexable description should be at least 110 characters`);
      assert.ok(!indexableDescriptions.has(route.description), `${route.path} description must be unique`);
      indexableDescriptions.add(route.description);
      assert.ok(route.changefreq, `${route.path} needs a sitemap changefreq`);
      assert.match(route.priority || '', /^(?:0(?:\.\d)?|1(?:\.0)?)$/, `${route.path} needs a valid sitemap priority`);
    }
  }
});

test('aliases resolve to catalogued canonical routes', () => {
  const sources = new Set<string>();
  for (const redirect of catalog.redirects) {
    assert.ok(!sources.has(redirect.from), `${redirect.from} alias is duplicated`);
    assert.ok(!routePaths.has(redirect.from), `${redirect.from} cannot be both a route and an alias`);
    assert.ok(routePaths.has(redirect.to), `${redirect.from} points to missing route ${redirect.to}`);
    sources.add(redirect.from);
  }
});

test('sitemap contains every and only indexable fixed route', async () => {
  const sitemap = await readFile(join(root, 'public/sitemap.xml'), 'utf8');
  const actual = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const expected = catalog.routes
    .filter((route) => !route.noindex)
    .map((route) => `https://www.heyheyy.me${route.path === '/' ? '/' : route.path}`);

  assert.deepEqual(actual.sort(), expected.sort());
  assert.equal(new Set(actual).size, actual.length, 'sitemap URLs must be unique');
});

test('base HTML ships complete fallback metadata', async () => {
  const html = await readFile(join(root, 'index.html'), 'utf8');
  const home = catalog.routes.find((route) => route.path === '/');
  assert.ok(home);
  const escapedTitle = home.title.replaceAll('&', '&amp;');
  assert.ok(html.includes(`<title>${escapedTitle}</title>`));
  assert.ok(html.includes(`name="description" content="${home.description}"`));

  for (const tag of [
    'name="robots"',
    'rel="canonical"',
    'property="og:title"',
    'property="og:description"',
    'property="og:image"',
    'property="og:image:alt"',
    'name="twitter:card"',
    'name="twitter:title"',
    'name="twitter:description"',
    'name="twitter:image"',
    'name="twitter:image:alt"',
  ]) assert.ok(html.includes(tag), `index.html is missing ${tag}`);
});

test('router and page sources reference every catalogued route', async () => {
  const app = await readFile(join(root, 'src/App.tsx'), 'utf8');
  const pageSources = await Promise.all([
    'src/pages/HomePage.tsx',
    'src/pages/PricingPage.tsx',
    'src/pages/ProductPage.tsx',
    'src/pages/SolutionsPage.tsx',
    'src/pages/BlogPage.tsx',
    'src/pages/AboutPage.tsx',
    'src/pages/ContactPage.tsx',
    'src/pages/TopicPageLayout.tsx',
    'src/pages/company/HelpCenterPage.tsx',
    'src/components/studio/DesignStudio.tsx',
  ].map((path) => readFile(join(root, path), 'utf8')));
  const source = `${app}\n${pageSources.join('\n')}`;

  for (const route of catalog.routes) {
    if (route.path === '/') continue;
    const leaf = route.path.slice(1);
    assert.ok(source.includes(`'${route.path}'`) || source.includes(`"${route.path}"`) || source.includes(`'${leaf}'`) || source.includes(`"${leaf}"`), `${route.path} is not referenced by the router or its page`);
  }
});

test('robots policy protects private and tokenized routes', async () => {
  const robots = await readFile(join(root, 'public/robots.txt'), 'utf8');
  for (const path of ['/admin', '/app', '/recover-data', '/reset-password', '/claim/', '/checkin/']) {
    assert.ok(robots.includes(`Disallow: ${path}`), `robots.txt must disallow ${path}`);
  }
  assert.ok(robots.includes('Sitemap: https://www.heyheyy.me/sitemap.xml'));
});

test('Vercel serves clean static route files before the SPA fallback', async () => {
  const config = JSON.parse(await readFile(join(root, 'vercel.json'), 'utf8'));
  assert.equal(config.cleanUrls, true);
  assert.equal(config.trailingSlash, false);
  assert.deepEqual(config.rewrites, [{ source: '/(.*)', destination: '/' }]);
});
