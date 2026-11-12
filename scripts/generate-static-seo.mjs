import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const catalogPath = join(projectRoot, 'src/seo/route-meta.json');
const indexPath = join(projectRoot, 'index.html');
const sitemapPath = join(projectRoot, 'public/sitemap.xml');
const distPath = join(projectRoot, 'dist');
const siteOrigin = 'https://www.heyheyy.me';
const defaultImage = `${siteOrigin}/marketing/og-default.png`;
const defaultImageAlt = 'HeyHeyy digital business cards and smart identity platform';

const escapeHtml = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;');

const escapeXml = (value) => escapeHtml(value).replaceAll("'", '&apos;');

function replaceOrInsert(html, pattern, replacement) {
  return pattern.test(html)
    ? html.replace(pattern, replacement)
    : html.replace('</head>', `    ${replacement}\n  </head>`);
}

function setMeta(html, attribute, name, content) {
  const pattern = new RegExp(`<meta\\s+${attribute}=["']${name}["'][^>]*>`, 'i');
  return replaceOrInsert(html, pattern, `<meta ${attribute}="${name}" content="${escapeHtml(content)}" />`);
}

function renderRouteHtml(template, route, canonicalPath = route.path) {
  const canonicalUrl = `${siteOrigin}${canonicalPath === '/' ? '/' : canonicalPath}`;
  const robots = route.noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  let html = replaceOrInsert(
    template,
    /<title>[^<]*<\/title>/i,
    `<title>${escapeHtml(route.title)}</title>`,
  );
  html = setMeta(html, 'name', 'description', route.description);
  html = setMeta(html, 'name', 'robots', robots);
  html = replaceOrInsert(
    html,
    /<link\s+rel=["']canonical["'][^>]*>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
  );

  html = setMeta(html, 'property', 'og:locale', 'en_US');
  html = setMeta(html, 'property', 'og:site_name', 'HeyHeyy');
  html = setMeta(html, 'property', 'og:type', 'website');
  html = setMeta(html, 'property', 'og:url', canonicalUrl);
  html = setMeta(html, 'property', 'og:title', route.title);
  html = setMeta(html, 'property', 'og:description', route.description);
  html = setMeta(html, 'property', 'og:image', defaultImage);
  html = setMeta(html, 'property', 'og:image:alt', defaultImageAlt);
  html = setMeta(html, 'property', 'og:image:width', '1200');
  html = setMeta(html, 'property', 'og:image:height', '630');

  html = setMeta(html, 'name', 'twitter:card', 'summary_large_image');
  html = setMeta(html, 'name', 'twitter:url', canonicalUrl);
  html = setMeta(html, 'name', 'twitter:title', route.title);
  html = setMeta(html, 'name', 'twitter:description', route.description);
  html = setMeta(html, 'name', 'twitter:image', defaultImage);
  html = setMeta(html, 'name', 'twitter:image:alt', defaultImageAlt);

  if (canonicalPath !== '/') {
    html = html.replace(/\s*<meta\s+name=["']keywords["'][^>]*>\s*/i, '\n');
  }
  return html;
}

function buildSitemap(routes) {
  const urls = routes
    .filter((route) => !route.noindex)
    .map((route) => [
      '  <url>',
      `    <loc>${escapeXml(`${siteOrigin}${route.path === '/' ? '/' : route.path}`)}</loc>`,
      `    <changefreq>${escapeXml(route.changefreq || 'monthly')}</changefreq>`,
      `    <priority>${escapeXml(route.priority || '0.5')}</priority>`,
      '  </url>',
    ].join('\n'))
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

async function writeSourceFiles(catalog) {
  const sourceHtml = await readFile(indexPath, 'utf8');
  const home = catalog.routes.find((route) => route.path === '/');
  if (!home) throw new Error('SEO catalog must include the / route.');
  await writeFile(indexPath, renderRouteHtml(sourceHtml, home), 'utf8');
  await writeFile(sitemapPath, buildSitemap(catalog.routes), 'utf8');
}

async function writeDistFiles(catalog) {
  const template = await readFile(join(distPath, 'index.html'), 'utf8');
  const routesByPath = new Map(catalog.routes.map((route) => [route.path, route]));
  const outputs = catalog.routes.map((route) => ({ path: route.path, canonicalPath: route.path, route }));

  for (const redirect of catalog.redirects) {
    const route = routesByPath.get(redirect.to);
    if (!route) throw new Error(`SEO redirect target ${redirect.to} has no metadata entry.`);
    outputs.push({ path: redirect.from, canonicalPath: redirect.to, route });
  }

  for (const output of outputs) {
    const outputPath = output.path === '/'
      ? join(distPath, 'index.html')
      : join(distPath, `${output.path.slice(1)}.html`);
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, renderRouteHtml(template, output.route, output.canonicalPath), 'utf8');
  }
}

const catalog = JSON.parse(await readFile(catalogPath, 'utf8'));
const modes = new Set(process.argv.slice(2));
if (modes.size === 0 || modes.has('--source')) await writeSourceFiles(catalog);
if (modes.size === 0 || modes.has('--dist')) await writeDistFiles(catalog);
