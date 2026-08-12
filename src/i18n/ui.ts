import en from '~/locales/en.json';

import { defaultLocale, type Locale } from './routing';

const localeModules = import.meta.glob<{ default: Record<string, unknown> }>('../locales/*.json', {
  eager: true,
});

const messages: Record<Locale, Record<string, unknown>> = Object.fromEntries(
  Object.entries(localeModules).map(([path, module]) => {
    const locale = path.split('/').pop()?.replace(/\.json$/, '') ?? '';
    return [locale, module.default];
  }),
);

function deepMerge(
  base: Record<string, unknown>,
  source: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(source)) {
    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      out[key] &&
      typeof out[key] === 'object' &&
      !Array.isArray(out[key])
    ) {
      out[key] = deepMerge(out[key] as Record<string, unknown>, value as Record<string, unknown>);
    } else {
      out[key] = value;
    }
  }
  return out;
}

export function getUi(locale: string): typeof en {
  if (locale === defaultLocale) return en;
  return deepMerge(
    en as Record<string, unknown>,
    messages[locale] ?? {},
  ) as typeof en;
}

export function t(locale: string, key: string): unknown {
  const ui = getUi(locale);
  return key
    .split('.')
    .reduce<unknown>(
      (acc, part) =>
        acc && typeof acc === 'object'
          ? (acc as Record<string, unknown>)[part]
          : undefined,
      ui,
    );
}
