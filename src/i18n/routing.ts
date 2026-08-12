import { getPublishedLocales, siteManifest } from '../config/manifest';

export const locales = getPublishedLocales();

export type Locale = string;

export const defaultLocale: Locale = siteManifest.site.defaultLocale;

export const LOCALE_LABELS: Record<Locale, string> = Object.fromEntries(
  siteManifest.site.locales
    .filter((locale) => locale.publishState === 'published')
    .map((locale) => [locale.code, locale.label]),
);

export function isDefaultLocale(locale: string): boolean {
  return locale === defaultLocale;
}

export function isLocale(value: string): value is Locale {
  return locales.includes(value);
}
