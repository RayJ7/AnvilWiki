import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'site-manifest.json'), 'utf8'));
const dist = path.join(root, 'dist');
const errors = [];

function outputFile(urlPath) {
  const clean = urlPath.replace(/^\//, '');
  return path.join(dist, clean, 'index.html');
}

function pageUrl(page) {
  const prefix = page.locale === manifest.site.defaultLocale ? '' : `/${page.locale}`;
  return `${prefix}/${page.category}/${page.slug}`;
}

function localizedPath(urlPath, locale) {
  return locale === manifest.site.defaultLocale ? urlPath : `/${locale}${urlPath}`;
}

if (!fs.existsSync(dist)) {
  errors.push('dist does not exist; run pnpm build first');
} else {
  const webManifestFile = path.join(dist, 'manifest.json');
  if (!fs.existsSync(webManifestFile)) {
    errors.push('web manifest was not built');
  } else {
    const webManifest = JSON.parse(fs.readFileSync(webManifestFile, 'utf8'));
    if (webManifest.name !== manifest.site.name || webManifest.short_name !== manifest.site.shortName) {
      errors.push('web manifest site identity does not match site-manifest.json');
    }
  }
  const pages = manifest.pages.filter((page) => page.publishState === 'published');
  const pageKeys = new Set(pages.map((page) => `${page.locale}/${page.category}/${page.slug}`));
  const locales = manifest.site.locales
    .filter((locale) => locale.publishState === 'published')
    .map((locale) => locale.code);

  for (const page of pages) {
    const url = pageUrl(page);
    const file = outputFile(url);
    if (!fs.existsSync(file)) {
      errors.push(`published article was not built: ${url}`);
      continue;
    }
    const html = fs.readFileSync(file, 'utf8');
    const canonical = `https://${manifest.site.domain}${url}`;
    if (!html.includes(`rel="canonical" href="${canonical}"`)) {
      errors.push(`article canonical is incorrect: ${url}`);
    }
  }

  for (const page of pages.filter((page) => page.locale === manifest.site.defaultLocale)) {
    for (const locale of locales.filter((locale) => locale !== manifest.site.defaultLocale)) {
      if (pageKeys.has(`${locale}/${page.category}/${page.slug}`)) continue;
      const fakeUrl = `/${locale}/${page.category}/${page.slug}`;
      if (fs.existsSync(outputFile(fakeUrl))) errors.push(`fake translated article was built: ${fakeUrl}`);
      const defaultHtml = fs.readFileSync(outputFile(pageUrl(page)), 'utf8');
      if (defaultHtml.includes(`href="${fakeUrl}"`)) {
        errors.push(`article links to a missing translation: ${fakeUrl}`);
      }
    }
  }

  for (const staticPage of manifest.staticPages.filter(
    (page) => page.localized && page.publishState === 'published',
  )) {
    for (const locale of locales) {
      const url = localizedPath(staticPage.path, locale);
      const file = staticPage.path === '/' && locale === manifest.site.defaultLocale
        ? path.join(dist, 'index.html')
        : outputFile(url);
      if (!fs.existsSync(file)) {
        errors.push(`published static page was not built: ${url}`);
        continue;
      }
      if (fs.readFileSync(file, 'utf8').trim() === 'Not Found') {
        errors.push(`published static page rendered Not Found: ${url}`);
      }
      if (
        staticPage.key === 'contact' &&
        !fs.readFileSync(file, 'utf8').includes(`mailto:${manifest.site.contactEmail}`)
      ) {
        errors.push(`contact page is missing the configured email: ${url}`);
      }
    }
  }

  const sitemapFiles = fs.readdirSync(dist).filter((name) => /^sitemap.*\.xml$/.test(name));
  const sitemap = sitemapFiles
    .map((name) => fs.readFileSync(path.join(dist, name), 'utf8'))
    .join('\n');
  for (const page of pages) {
    const url = `https://${manifest.site.domain}${pageUrl(page)}`;
    if (!sitemap.includes(url)) errors.push(`sitemap is missing published article: ${url}`);
  }
  for (const staticPage of manifest.staticPages.filter(
    (page) => page.localized && page.publishState === 'published',
  )) {
    for (const locale of locales) {
      const urlPath = localizedPath(staticPage.path, locale);
      const url = `https://${manifest.site.domain}${urlPath}`;
      if (!sitemap.includes(url)) errors.push(`sitemap is missing published static page: ${url}`);
    }
  }
}

if (errors.length > 0) {
  console.error(`Build validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log('Build validation passed: routes, canonicals, localized pages, and sitemap match the manifest.');
}
