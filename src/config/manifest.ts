import manifestData from '../../site-manifest.json';

export type PublishState = 'draft' | 'review' | 'published';

export interface ManifestLocale {
  code: string;
  label: string;
  publishState: 'draft' | 'published';
}

export interface ManifestCategory {
  key: string;
  path: string;
  icon: string;
  order: number;
  publishState: 'draft' | 'published';
}

export interface ManifestPage {
  locale: string;
  category: string;
  slug: string;
  intentId: string;
  sourcePackId: string;
  heroAssetId: string;
  contentFile: string;
  publishState: PublishState;
}

export interface SiteManifest {
  manifestVersion: number;
  templateVersion: string;
  mode: 'template-demo' | 'production';
  site: typeof manifestData.site;
  categories: ManifestCategory[];
  staticPages: typeof manifestData.staticPages;
  sourcePacks: typeof manifestData.sourcePacks;
  assets: typeof manifestData.assets;
  pages: ManifestPage[];
  quality: typeof manifestData.quality;
}

export const siteManifest = manifestData as SiteManifest;

export function getPublishedLocales(): string[] {
  return siteManifest.site.locales
    .filter((locale) => locale.publishState === 'published')
    .map((locale) => locale.code);
}

export function getPublishedCategories(): ManifestCategory[] {
  return siteManifest.categories
    .filter((category) => category.publishState === 'published')
    .sort((a, b) => a.order - b.order);
}

export function getPublishedPages(): ManifestPage[] {
  const publishedLocales = new Set(getPublishedLocales());
  const publishedCategories = new Set(getPublishedCategories().map((category) => category.key));
  return siteManifest.pages.filter(
    (page) =>
      page.publishState === 'published' &&
      publishedLocales.has(page.locale) &&
      publishedCategories.has(page.category),
  );
}

export function getPublishedPage(
  locale: string,
  category: string,
  slug: string,
): ManifestPage | undefined {
  return getPublishedPages().find(
    (page) => page.locale === locale && page.category === category && page.slug === slug,
  );
}

export function getPublishedPageLocales(category: string, slug: string): string[] {
  const publishedLocales = getPublishedLocales();
  return publishedLocales.filter((locale) => getPublishedPage(locale, category, slug));
}

export function getPublishedPageUrls(): string[] {
  const defaultLocale = siteManifest.site.defaultLocale;
  return getPublishedPages().map((page) => {
    const prefix = page.locale === defaultLocale ? '' : `/${page.locale}`;
    return `${prefix}/${page.category}/${page.slug}`;
  });
}
