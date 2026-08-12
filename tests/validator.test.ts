import { describe, expect, it } from 'vitest';

import manifest from '../site-manifest.json';
import { validateManifestData } from '../scripts/validate-site.mjs';

describe('site manifest validator', () => {
  it('accepts the checked-in template demo manifest', () => {
    expect(validateManifestData(structuredClone(manifest), process.cwd())).toEqual([]);
  });

  it('rejects placeholder evidence in production mode', () => {
    const candidate = structuredClone(manifest);
    candidate.mode = 'production';

    const errors = validateManifestData(candidate, process.cwd());

    expect(errors.some((error) => error.includes('template-demo'))).toBe(true);
    expect(errors.some((error) => error.includes('example.com'))).toBe(true);
  });

  it('rejects one image reused for different intents in the same locale', () => {
    const candidate = structuredClone(manifest);
    const pyra = candidate.pages.find((page) => page.slug === 'pyra');
    if (!pyra) throw new Error('Fixture page missing');
    pyra.heroAssetId = 'gelum-cover';

    const errors = validateManifestData(candidate, process.cwd());

    expect(errors.some((error) => error.includes('reuses asset'))).toBe(true);
  });
});
