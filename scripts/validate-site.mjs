import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import Ajv2020 from 'ajv/dist/2020.js';

const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = path.resolve(path.dirname(scriptPath), '..');

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function listFiles(directory, suffix) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(target, suffix) : target.endsWith(suffix) ? [target] : [];
  });
}

function frontmatterValue(content, key) {
  const block = content.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/u)?.[1] ?? '';
  const value = block.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1]?.trim();
  return value?.replace(/^['"]|['"]$/g, '');
}

function duplicateValues(items, key) {
  const seen = new Set();
  const duplicates = new Set();
  for (const item of items) {
    const value = key(item);
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }
  return [...duplicates];
}

export function validateManifestData(manifest, root = projectRoot) {
  const errors = [];
  const schema = readJson(path.join(root, 'site-manifest.schema.json'));
  const validateSchema = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
  if (!validateSchema(manifest)) {
    for (const issue of validateSchema.errors ?? []) {
      errors.push(`schema ${issue.instancePath || '/'} ${issue.message}`);
    }
    return errors;
  }

  const publishedLocales = manifest.site.locales
    .filter((locale) => locale.publishState === 'published')
    .map((locale) => locale.code);
  const publishedCategories = manifest.categories
    .filter((category) => category.publishState === 'published')
    .map((category) => category.key);
  const sourcePacks = new Map(manifest.sourcePacks.map((pack) => [pack.id, pack]));
  const assets = new Map(manifest.assets.map((asset) => [asset.id, asset]));
  const publishedPages = manifest.pages.filter((page) => page.publishState === 'published');

  if (!publishedLocales.includes(manifest.site.defaultLocale)) {
    errors.push('site.defaultLocale must be a published locale');
  }
  for (const [mode, colors] of Object.entries({ light: manifest.site.theme.light, dark: manifest.site.theme.dark })) {
    for (const [key, value] of Object.entries(colors)) {
      if (!/^\d+(?:\.\d+)?\s+\d+(?:\.\d+)?%\s+\d+(?:\.\d+)?%$/.test(value)) {
        errors.push(`site.theme.${mode}.${key} must use HSL channels such as "152 60% 48%"`);
      }
    }
  }

  for (const duplicate of duplicateValues(manifest.site.locales, (locale) => locale.code)) {
    errors.push(`duplicate locale: ${duplicate}`);
  }
  for (const duplicate of duplicateValues(manifest.categories, (category) => category.key)) {
    errors.push(`duplicate category: ${duplicate}`);
  }
  for (const duplicate of duplicateValues(manifest.sourcePacks, (pack) => pack.id)) {
    errors.push(`duplicate source pack: ${duplicate}`);
  }
  for (const duplicate of duplicateValues(manifest.assets, (asset) => asset.id)) {
    errors.push(`duplicate asset: ${duplicate}`);
  }
  for (const duplicate of duplicateValues(
    manifest.pages,
    (page) => `${page.locale}/${page.category}/${page.slug}`,
  )) {
    errors.push(`duplicate page: ${duplicate}`);
  }

  for (const locale of publishedLocales) {
    const localeFile = path.join(root, 'src', 'locales', `${locale}.json`);
    if (!fs.existsSync(localeFile)) {
      errors.push(`published locale ${locale} is missing src/locales/${locale}.json`);
      continue;
    }
    try {
      const messages = readJson(localeFile);
      if (locale === manifest.site.defaultLocale) {
        for (const category of publishedCategories) {
          if (!messages.nav?.[category]) errors.push(`${locale}.json is missing nav.${category}`);
          if (!messages.overview?.[category]) errors.push(`${locale}.json is missing overview.${category}`);
        }
      }
    } catch (error) {
      errors.push(`src/locales/${locale}.json is not valid JSON: ${error.message}`);
    }
  }

  const usedAssets = new Map();
  for (const page of publishedPages) {
    const pageKey = `${page.locale}/${page.category}/${page.slug}`;
    if (!publishedLocales.includes(page.locale)) errors.push(`${pageKey} uses an unpublished locale`);
    if (!publishedCategories.includes(page.category)) errors.push(`${pageKey} uses an unpublished category`);
    if (!sourcePacks.has(page.sourcePackId)) errors.push(`${pageKey} references missing source pack ${page.sourcePackId}`);
    if (!assets.has(page.heroAssetId)) errors.push(`${pageKey} references missing asset ${page.heroAssetId}`);

    const expectedFile = `src/content/wiki/${pageKey}.mdx`;
    if (page.contentFile.replaceAll('\\', '/') !== expectedFile) {
      errors.push(`${pageKey} contentFile must be ${expectedFile}`);
    }
    const contentFile = path.join(root, page.contentFile);
    if (!fs.existsSync(contentFile)) {
      errors.push(`${pageKey} content file does not exist`);
      continue;
    }
    const content = fs.readFileSync(contentFile, 'utf8');
    for (const [frontmatterKey, manifestValue] of [
      ['category', page.category],
      ['intentId', page.intentId],
      ['sourcePackId', page.sourcePackId],
      ['heroAssetId', page.heroAssetId],
    ]) {
      if (frontmatterValue(content, frontmatterKey) !== manifestValue) {
        errors.push(`${pageKey} frontmatter ${frontmatterKey} does not match the manifest`);
      }
    }
    if (!frontmatterValue(content, 'imageAlt')) errors.push(`${pageKey} is missing imageAlt`);
    if (!frontmatterValue(content, 'checkedAt')) errors.push(`${pageKey} is missing checkedAt`);

    const assetUseKey = `${page.locale}:${page.heroAssetId}`;
    const previousIntent = usedAssets.get(assetUseKey);
    if (previousIntent && previousIntent !== page.intentId) {
      errors.push(`${pageKey} reuses asset ${page.heroAssetId} for a different intent`);
    }
    usedAssets.set(assetUseKey, page.intentId);

    if (manifest.mode === 'production') {
      const title = frontmatterValue(content, 'title') ?? '';
      const description = frontmatterValue(content, 'description') ?? '';
      if (title.length < 40 || title.length > 60) {
        errors.push(`${pageKey} title must be 40-60 characters in production`);
      }
      if (description.length < 140 || description.length > 160) {
        errors.push(`${pageKey} description must be 140-160 characters in production`);
      }
      if (frontmatterValue(content, 'evidenceState') === 'template-demo') {
        errors.push(`${pageKey} cannot publish template-demo evidence in production`);
      }
    }
  }

  const registeredFiles = new Set(manifest.pages.map((page) => path.resolve(root, page.contentFile)));
  for (const contentFile of listFiles(path.join(root, 'src', 'content', 'wiki'), '.mdx')) {
    if (!registeredFiles.has(path.resolve(contentFile))) {
      errors.push(`unregistered MDX content: ${path.relative(root, contentFile).replaceAll('\\', '/')}`);
    }
  }

  for (const asset of manifest.assets) {
    if (!fs.existsSync(path.join(root, asset.file))) errors.push(`asset file does not exist: ${asset.file}`);
    if (manifest.mode === 'production' && ['pending', 'template-owned-demo'].includes(asset.rightsState)) {
      errors.push(`asset ${asset.id} has non-publishable rightsState ${asset.rightsState}`);
    }
  }

  for (const pack of manifest.sourcePacks) {
    if (manifest.mode === 'production' && ['pending', 'template-demo'].includes(pack.evidenceState)) {
      errors.push(`source pack ${pack.id} has non-publishable evidenceState ${pack.evidenceState}`);
    }
    for (const source of pack.sources) {
      if (!/^https:\/\//.test(source.url)) errors.push(`source pack ${pack.id} has a non-HTTPS source`);
      if (manifest.mode === 'production' && /example\.com/i.test(source.url)) {
        errors.push(`source pack ${pack.id} still uses example.com`);
      }
    }
  }

  if (manifest.mode === 'production') {
    if (manifest.quality.forbiddenRuntimeTerms.length === 0) {
      errors.push('production manifest must list old game terms in quality.forbiddenRuntimeTerms');
    }
    for (const [key, url] of Object.entries(manifest.site.social)) {
      if (url && /example\.com/i.test(url)) errors.push(`site.social.${key} still uses example.com`);
    }
    const runtimeFiles = [
      ...listFiles(path.join(root, 'src'), '.ts'),
      ...listFiles(path.join(root, 'src'), '.astro'),
      ...listFiles(path.join(root, 'src'), '.json'),
      ...listFiles(path.join(root, 'src'), '.mdx'),
      ...listFiles(path.join(root, 'public'), '.json'),
      ...listFiles(path.join(root, 'public'), '.txt'),
    ];
    for (const term of manifest.quality.forbiddenRuntimeTerms) {
      for (const file of runtimeFiles) {
        if (fs.readFileSync(file, 'utf8').toLowerCase().includes(term.toLowerCase())) {
          errors.push(`forbidden runtime term "${term}" remains in ${path.relative(root, file).replaceAll('\\', '/')}`);
        }
      }
    }
  }

  return errors;
}

export function validateManifestFile(manifestFile, root = projectRoot) {
  return validateManifestData(readJson(manifestFile), root);
}

if (process.argv[1] && path.resolve(process.argv[1]) === scriptPath) {
  const manifestFile = path.resolve(process.argv[2] ?? path.join(projectRoot, 'site-manifest.json'));
  const errors = validateManifestFile(manifestFile, projectRoot);
  if (errors.length > 0) {
    console.error(`Site validation failed with ${errors.length} error(s):`);
    for (const error of errors) console.error(`- ${error}`);
    process.exitCode = 1;
  } else {
    console.log(`Site validation passed: ${path.relative(projectRoot, manifestFile)}`);
  }
}
