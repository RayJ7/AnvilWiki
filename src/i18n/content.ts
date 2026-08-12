import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

import {
  getPublishedPage,
  getPublishedPageLocales,
  getPublishedPages,
} from '~/config/manifest';
import { isLocale, type Locale } from './routing';

export type WikiEntry = CollectionEntry<'wiki'>;

export interface ResolvedEntry {
  entry: WikiEntry;
}

export function parseEntryId(
  id: string,
): { locale: Locale; category: string; slug: string } | null {
  const cleanId = id.replace(/\.mdx$/, '');
  const parts = cleanId.split('/');
  if (parts.length < 3) return null;
  const [locale, category, ...rest] = parts;
  if (!isLocale(locale)) return null;
  return { locale, category, slug: rest.join('/') };
}

export function isPublishedEntry(entry: WikiEntry): boolean {
  const parsed = parseEntryId(entry.id);
  return Boolean(
    parsed && getPublishedPage(parsed.locale, parsed.category, parsed.slug),
  );
}

export async function getPublishedEntry(
  category: string,
  slug: string,
  locale: Locale,
): Promise<ResolvedEntry | null> {
  if (!getPublishedPage(locale, category, slug)) return null;
  const entry = await getEntry('wiki', `${locale}/${category}/${slug}`);
  return entry ? { entry } : null;
}

export async function getEntriesByCategory(category: string, locale: Locale): Promise<WikiEntry[]> {
  const all = await getCollection('wiki');
  return all
    .filter((entry) => {
      const parsed = parseEntryId(entry.id);
      return (
        parsed?.locale === locale &&
        parsed.category === category &&
        isPublishedEntry(entry)
      );
    })
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function getAllEntriesByCategory(category: string): Promise<WikiEntry[]> {
  const all = await getCollection('wiki');
  return all
    .filter((entry) => parseEntryId(entry.id)?.category === category && isPublishedEntry(entry))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function localesForEntry(category: string, slug: string): Promise<Locale[]> {
  return getPublishedPageLocales(category, slug);
}

export async function getRecentEntries(locale: Locale, limit = 6): Promise<WikiEntry[]> {
  const all = await getCollection('wiki');
  return all
    .filter((entry) => parseEntryId(entry.id)?.locale === locale && isPublishedEntry(entry))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
    .slice(0, limit);
}

export async function getRelatedEntries(
  current: WikiEntry,
  locale: Locale,
  limit = 3,
): Promise<WikiEntry[]> {
  if (current.data.tags.length === 0) return [];
  const all = await getCollection('wiki');
  return all
    .filter((entry) => {
      if (entry.id === current.id || !isPublishedEntry(entry)) return false;
      if (parseEntryId(entry.id)?.locale !== locale) return false;
      return entry.data.tags.some((tag: string) => current.data.tags.includes(tag));
    })
    .slice(0, limit);
}

export function getPublishedContentPages() {
  return getPublishedPages();
}
