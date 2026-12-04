#!/usr/bin/env node
/**
 * Changed by Roesberg Engineering (not in upstream embedpdf).
 *
 * Turns the packages this branch changes into Roesberg Engineering's own, for
 * GitHub Packages, which takes only the owner's scope: `@embedpdf/<name>`
 * becomes `@roesbergengineering/embedpdf-<name>`, version `<upstream>-roes.<n>`,
 * published to npm.pkg.github.com. Consumers map them back with npm
 * `overrides`, so `import '@embedpdf/…'` stays as it is. Their dependencies on
 * the other `@embedpdf` packages stay npm's.
 *
 * Writes the package.json files in place and copies NOTICE and
 * ROESBERG-CHANGES.md into each package: meant for a throwaway checkout (the
 * publish workflow), never committed.
 *
 *   node scripts/roesberg-prepare-publish.mjs <n>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCOPE = '@roesbergengineering';
const REGISTRY = 'https://npm.pkg.github.com';
const REPOSITORY = 'git+https://github.com/RoesbergEngineering/embed-pdf-viewer.git';
/** The packages this branch changes, by directory. */
const PACKAGES = [
  'packages/engine/main',
  'packages/plugin/fonts',
  'packages/plugin/annotation',
  'packages/framework/angular',
];
const EXTRA_FILES = ['NOTICE', 'ROESBERG-CHANGES.md'];

const n = process.argv[2];
if (!/^[1-9]\d*$/.test(n ?? '')) {
  console.error('usage: node scripts/roesberg-prepare-publish.mjs <n>   (n = 1, 2, …)');
  process.exit(1);
}

for (const dir of PACKAGES) {
  const file = path.join(root, dir, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
  const upstream = pkg.name;
  if (!upstream.startsWith('@embedpdf/')) {
    console.error(`${dir}: named ${upstream}, prepared already?`);
    process.exit(1);
  }
  if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) {
    console.error(`${dir}: version ${pkg.version} is not an upstream release`);
    process.exit(1);
  }
  pkg.name = `${SCOPE}/embedpdf-${upstream.slice('@embedpdf/'.length)}`;
  pkg.version = `${pkg.version}-roes.${n}`;
  pkg.description = `${pkg.description} Roesberg Engineering's build of ${upstream}, see ROESBERG-CHANGES.md.`;
  pkg.repository = { ...pkg.repository, url: REPOSITORY };
  // GitHub Packages decides visibility itself; npm's `access` does not apply there.
  const { access: _access, ...publishConfig } = pkg.publishConfig ?? {};
  pkg.publishConfig = { ...publishConfig, registry: REGISTRY };
  pkg.files = [...new Set([...(pkg.files ?? []), ...EXTRA_FILES])];
  for (const extra of EXTRA_FILES) {
    fs.copyFileSync(path.join(root, extra), path.join(root, dir, extra));
  }
  fs.writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`);
  console.log(`${upstream} -> ${pkg.name}@${pkg.version}`);
}
