/*
 * Keep this program deterministic: identical inputs must produce the same bytes
 * on every run. Use fixed file copies and no timestamps so the judge can
 * reproduce the output and compare the dossier reliably.
 */
// Static-site hand-in entry point. Development and screenshots need no build.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = dirname(fileURLToPath(import.meta.url));
const { statSync } = process.getBuiltinModule('fs');
for (const name of ['app', 'screenshots']) {
  if (!statSync(join(here, name), { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`Required directory missing beside main.ts: ${name}/`);
  }
}
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
if (output === here || ['app', 'screenshots', 'vendor', '.makefun'].some(name => output === join(here, name) || output.startsWith(join(here, name) + '/'))) {
  throw new Error('Choose an output directory separate from the source directories.');
}
mkdirSync(output, { recursive: true });
for (const name of ['app', 'screenshots']) {
  const destination = join(output, name);
  rmSync(destination, { recursive: true, force: true });
  cpSync(join(here, name), destination, { recursive: true });
}
writeFileSync(join(output, 'dossier.json'), buildDossier(output, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
}));
console.log(`Static app, four screenshots, and dossier written to ${output}`);
