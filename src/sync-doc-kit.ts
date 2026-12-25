import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

import { banner, card, hero, lost } from '../doc-kit/brand-art.js';
import { checkImage } from '../doc-kit/check-image.js';
import type { ImageKind } from '../doc-kit/check-image.js';
import { readMark } from '../doc-kit/mark.js';
import { bannerOf, bottom, place, top } from '../doc-kit/readme.js';
import type { RepositoryBrand } from '../doc-kit/readme.js';
import { loadCatalog } from './catalog.js';
import type { Catalog } from './schema.js';

const KIT = new URL('../doc-kit/', import.meta.url);
const SITE_FILES = ['define-docs.mjs', 'pages.mjs', 'style.css', 'theme.mjs'];
const MANIFEST = '.github/doc-kit.json';

const slash = (text: string): string => text.replaceAll('\r\n', '\n');
const sum = (content: string | Uint8Array): string => createHash('sha256').update(content).digest('hex');

/** Every repository with a brand: the ones at an entry, and the ones that have none. */
function brandsIn(catalog: Catalog): RepositoryBrand[] {
  const atEntries = catalog.entries.flatMap(({ brand, source }) =>
    brand && 'repository' in source && typeof source.repository === 'string' ? [{ ...brand, repository: source.repository }] : []);
  return [...(catalog.brands ?? []), ...atEntries];
}

export function brandOf(catalog: Catalog, repository: string): RepositoryBrand {
  const brand = brandsIn(catalog).find((one) => one.repository.toLowerCase() === repository.toLowerCase());
  if (brand === undefined) throw new Error(`${repository} has no brand in catalog.yml.`);
  return brand;
}

/** Writes the banner, the made parts of the README, the site kit and the check into a repository. */
export function syncDocKit(repo: string, brand: RepositoryBrand, catalog: Catalog): void {
  const at = (file: string): string => join(repo, file);
  const files: Record<string, string> = {};
  const write = (file: string, content: string | Uint8Array): void => {
    mkdirSync(dirname(at(file)), { recursive: true });
    writeFileSync(at(file), content);
    files[file] = sum(content);
  };
  const image = (file: string, kind: ImageKind, svg: string): void => {
    const problems = checkImage(svg, kind);
    if (problems.length > 0) throw new Error(`${file} breaks the image rules: ${problems.join(' ')}`);
    write(file, svg);
  };

  // Look at everything first, so that a refusal leaves the repository as it was.
  const markSvg = slash(readFileSync(at(brand.mark), 'utf8'));
  const art = { name: brand.name, promise: brand.promise, mark: readMark(markSvg) };
  const made = { top: top(brand), end: bottom(brand, readdirSync(repo)) };
  const readme = place(slash(readFileSync(at('README.md'), 'utf8')), made.top, made.end);
  const siteFiles = [...SITE_FILES, 'mark.svg', 'site.json', 'hero.svg', 'hero-light.svg', 'lost.svg', 'lost-light.svg'];
  if (existsSync(at('website/kit'))) {
    for (const name of readdirSync(at('website/kit'))) {
      if (!siteFiles.includes(name)) throw new Error(`website/kit/${name} is not part of the doc-kit. Move it out of the folder first.`);
    }
  }

  image(bannerOf(brand, 'dark'), 'banner', banner(art, 'dark'));
  image(bannerOf(brand, 'light'), 'banner', banner(art, 'light'));
  writeFileSync(at('README.md'), readme);

  if (brand.docs !== undefined && existsSync(at('website'))) {
    const named = { ...art, ...brand.site };
    const folder = brand.folder ?? 'docs';
    const shared = card({ ...named, address: new URL(brand.docs).host });
    const problems = checkImage(shared, 'card');
    if (problems.length > 0) throw new Error(`The share card breaks the image rules: ${problems.join(' ')}`);
    write(`${folder}/public/og-image.png`, new Resvg(shared).render().asPng());
    for (const name of SITE_FILES) write(`website/kit/${name}`, slash(readFileSync(new URL(`site/${name}`, KIT), 'utf8')));
    write('website/kit/mark.svg', markSvg);
    image('website/kit/hero.svg', 'hero', hero(named, 'dark'));
    image('website/kit/hero-light.svg', 'hero', hero(named, 'light'));
    image('website/kit/lost.svg', 'lost', lost('dark'));
    image('website/kit/lost-light.svg', 'lost', lost('light'));
    const others = brandsIn(catalog).filter((one) => one.repository !== brand.repository && one.page.includes('/tools/'))
      .map(({ name, promise, page }) => ({ name, promise, page })).sort((a, b) => a.name.localeCompare(b.name));
    write('website/kit/site.json', `${JSON.stringify({ name: named.name, promise: named.promise, docs: brand.docs, page: brand.page, repository: `https://github.com/${brand.repository}`, ...(brand.branch === undefined ? {} : { branch: brand.branch }), folder, others }, null, 2)}\n`);
  }

  mkdirSync(at('scripts'), { recursive: true });
  copyFileSync(new URL('check-doc-kit.mjs', KIT), at('scripts/check-doc-kit.mjs'));
  mkdirSync(at('.github'), { recursive: true });
  writeFileSync(at(MANIFEST), `${JSON.stringify({ files, readme: { top: sum(made.top), end: sum(made.end) } }, null, 2)}\n`);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [folder, repository] = process.argv.slice(2);
  if (folder === undefined) {
    console.error('Usage: npm run sync:doc-kit -- <repository folder> [AraneaDev/name]');
    process.exitCode = 1;
  } else {
    const catalog = loadCatalog(readFileSync(fileURLToPath(new URL('../catalog.yml', import.meta.url)), 'utf8'));
    const repo = resolve(folder);
    const brand = brandOf(catalog, repository ?? `AraneaDev/${repo.split(/[\\/]/u).at(-1)}`);
    syncDocKit(repo, brand, catalog);
    console.log(`${brand.name}: banner, README and ${existsSync(join(repo, 'website')) ? 'site' : 'no site'} are up to date. Check it with node scripts/check-doc-kit.mjs`);
  }
}
