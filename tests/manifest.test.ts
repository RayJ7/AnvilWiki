import { describe, expect, it } from 'vitest';

import manifest from '../site-manifest.json';
import {
  getPublishedLocales,
  getPublishedPage,
  getPublishedPageLocales,
  getPublishedPageUrls,
} from '~/config/manifest';

describe('site manifest publication contract', () => {
  it('uses the manifest as the published locale source of truth', () => {
    expect(getPublishedLocales()).toEqual(['en', 'ja']);
  });

  it('publishes only article URLs backed by localized content', () => {
    const urls = getPublishedPageUrls();

    expect(urls).toContain('/bosses/pyra');
    expect(urls).not.toContain('/ja/bosses/pyra');
    expect(urls).toContain('/ja/bosses/gelum');
  });

  it('returns only real translations for hreflang alternates', () => {
    expect(getPublishedPageLocales('bosses', 'gelum')).toEqual(['en', 'ja']);
    expect(getPublishedPageLocales('bosses', 'pyra')).toEqual(['en']);
  });

  it('looks up a page by locale, category, and slug', () => {
    const page = getPublishedPage('en', 'guides', 'beginner-guide');

    expect(page?.intentId).toBe('anvil-quest-beginner-guide');
    expect(page?.sourcePackId).toBe('demo-gameplay-pack');
    expect(manifest.mode).toBe('template-demo');
  });

  it('publishes the contact email and localized contact page', () => {
    expect(manifest.site.contactEmail).toBe('wuzhihun_shen@outlook.com');
    expect(manifest.staticPages).toContainEqual({
      key: 'contact',
      path: '/contact',
      localized: true,
      publishState: 'published',
    });
  });
});
