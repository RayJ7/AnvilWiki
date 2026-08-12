import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { validateManifestFile } from './validate-site.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const manifestFlag = args.indexOf('--manifest');
const candidateArg = manifestFlag >= 0 ? args[manifestFlag + 1] : args.find((arg) => !arg.startsWith('--'));

if (!candidateArg) {
  console.error('Usage: pnpm init-site --manifest <path-to-site-manifest.json> [--dry-run]');
  process.exit(1);
}

const candidate = path.resolve(candidateArg);
if (!fs.existsSync(candidate)) {
  console.error(`Manifest not found: ${candidate}`);
  process.exit(1);
}

const errors = validateManifestFile(candidate, root);
if (errors.length > 0) {
  console.error(`Candidate manifest failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

if (dryRun) {
  console.log(`Dry run passed: ${candidate}`);
} else {
  const target = path.join(root, 'site-manifest.json');
  if (path.resolve(candidate) !== path.resolve(target)) fs.copyFileSync(candidate, target);
  console.log('site-manifest.json initialized. Run pnpm release-check before publishing.');
}
