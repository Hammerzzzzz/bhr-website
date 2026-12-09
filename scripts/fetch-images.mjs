// Downloads the images and PDFs used by the site from the current
// brewerhardingrowe.com into public/. Files that already exist are skipped,
// so once they are committed the new site no longer depends on the old one.
//
//   node scripts/fetch-images.mjs          # fetch anything missing
//   node scripts/fetch-images.mjs --force  # re-download everything

import { mkdir, writeFile, access, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://www.brewerhardingrowe.com/';
const force = process.argv.includes('--force');

const json = async (p) => JSON.parse(await readFile(join(root, p), 'utf8'));
const services = await json('src/data/services.json');
const team = await json('src/data/team.json');
const site = await json('src/data/site.json');

const files = new Set([
  'images/logo.svg',
  'images/footer-logo.svg',
  'images/favicon/apple-touch-icon.png',
  'images/favicon/favicon-32x32.png',
  'images/favicon/favicon-16x16.png',
  'images/Careers_Solicitors.png',
  'images/Careers_SupportStaff.png',
  'images/Careers_Training.png',
  'images/Career_Opportunity.png',
  'images/DisputeOverAWill.jpg',
]);
for (const s of services) {
  files.add(`images/${s.image}`);
  files.add(`images/${s.homeImage}`);
  if (s.download) files.add(s.download.file);
}
for (const p of team) {
  files.add(`images/Experts/${p.id}_Thumb.jpg`);
  files.add(`images/Experts/${p.id}_Profile.jpg`);
}
for (const a of site.accreditations) files.add(`images/${a.logo}`);

const exists = (p) => access(p).then(() => true, () => false);
let ok = 0, skipped = 0, failed = 0;

await Promise.all([...files].map(async (rel) => {
  const dest = join(root, 'public', rel);
  if (!force && (await exists(dest))) { skipped++; return; }
  try {
    const res = await fetch(ORIGIN + rel, { headers: { 'user-agent': 'bhr-site-build' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, Buffer.from(await res.arrayBuffer()));
    ok++;
  } catch (e) {
    failed++;
    console.warn(`  ! ${rel}: ${e.message}`);
  }
}));

console.log(`fetch-images: ${ok} downloaded, ${skipped} already present, ${failed} failed (of ${files.size})`);
// Never fail the build because an image could not be fetched.
