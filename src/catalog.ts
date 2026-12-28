import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';
import type { Brand, Catalog, CatalogEntry, LocalSource, Moment, Source, ValidationProblem } from './schema.js';
import { isRecord, MOMENTS, RELEASE_DATE, RELEASE_TAG } from './schema.js';

const SHA = /^[0-9a-f]{40}$/;
const REPOSITORY = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

function requiredString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${field} must be a non-empty string`);
  return value;
}

function rejectUnknownKeys(value: Record<string, unknown>, allowed: string[], field: string): void {
  const unknown = Object.keys(value).find((key) => !allowed.includes(key));
  if (unknown) throw new Error(`${field} unknown key: ${unknown}`);
}

function loadBrand(value: unknown, page: string | undefined, field: string): Brand {
  if (!isRecord(value)) throw new Error(`${field} must be an object`);
  rejectUnknownKeys(value, ['name', 'promise', 'mark', 'banner', 'page', 'docs', 'folder', 'platforms', 'workflow', 'branch', 'observatory', 'npm', 'released', 'repository', 'site', 'moment', 'menu'], field);
  const optional = (key: 'banner' | 'docs' | 'folder' | 'platforms' | 'workflow' | 'branch'): Partial<Brand> => (value[key] === undefined ? {} : { [key]: requiredString(value[key], `${field}.${key}`) });
  if (value.moment !== undefined && !(typeof value.moment === 'string' && Object.hasOwn(MOMENTS, value.moment))) throw new Error(`${field}.moment must be one of ${Object.keys(MOMENTS).join(', ')}`);
  return {
    name: requiredString(value.name, `${field}.name`),
    promise: requiredString(value.promise, `${field}.promise`),
    mark: requiredString(value.mark, `${field}.mark`),
    page: requiredString(value.page ?? page, `${field}.page`),
    ...optional('banner'), ...optional('docs'), ...optional('folder'), ...optional('platforms'), ...optional('workflow'), ...optional('branch'),
    ...(value.observatory === true ? { observatory: true } : {}),
    ...(isRecord(value.site) ? { site: { name: requiredString(value.site.name, `${field}.site.name`), promise: requiredString(value.site.promise, `${field}.site.promise`) } } : {}),
    ...(value.npm === true ? { npm: true } : {}),
    ...(value.released === false ? { released: false } : {}),
    ...(value.moment === undefined ? {} : { moment: value.moment as Moment }),
    ...(value.menu === false ? { menu: false } : {}),
  };
}

export function loadCatalog(text: string): Catalog {
  let raw: unknown;
  try { raw = parse(text); } catch (error) { throw new Error(`catalog YAML is invalid: ${String(error)}`); }
  if (!isRecord(raw)) throw new Error('catalog must be an object');
  const marketplace = requiredString(raw.marketplace, 'marketplace');
  if (!Array.isArray(raw.entries)) throw new Error('entries must be an array');
  const entries: CatalogEntry[] = raw.entries.map((value, index) => {
    const at = `entries[${index}]`;
    if (!isRecord(value)) throw new Error(`${at} must be an object`);
    const kind = requiredString(value.kind, `${at}.kind`);
    if (kind !== 'skill' && kind !== 'plugin' && kind !== 'site') throw new Error(`${at}.kind unknown entry kind: ${kind}`);
    const sourceValue = value.source;
    if (!isRecord(sourceValue)) throw new Error(`${at}.source must be an object`);
    const sourceType = requiredString(sourceValue.type, `${at}.source.type`);
    let source: Source;
    if (sourceType === 'local') {
      rejectUnknownKeys(sourceValue, ['type', 'path'], `${at}.source`);
      source = { type: 'local', path: requiredString(sourceValue.path, `${at}.source.path`) };
    } else if (sourceType === 'github') {
      rejectUnknownKeys(sourceValue, ['type', 'repository', 'path', 'commit', 'tag', 'released'], `${at}.source`);
      source = {
        type: 'github',
        ...(sourceValue.path === undefined ? {} : { path: requiredString(sourceValue.path, `${at}.source.path`) }),
        ...(sourceValue.tag === undefined ? {} : { tag: requiredString(sourceValue.tag, `${at}.source.tag`) }),
        ...(sourceValue.released === undefined ? {} : { released: requiredString(sourceValue.released, `${at}.source.released`) }),
        repository: requiredString(sourceValue.repository, `${at}.source.repository`).replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, ''),
        commit: requiredString(sourceValue.commit, `${at}.source.commit`),
      };
    } else if (sourceType === 'site-only') {
      rejectUnknownKeys(sourceValue, ['type', 'repository', 'commit', 'tag', 'released'], `${at}.source`);
      source = Object.keys(sourceValue).length === 1 ? { type: 'site-only' } : {
        type: 'site-only',
        repository: requiredString(sourceValue.repository, `${at}.source.repository`),
        commit: requiredString(sourceValue.commit, `${at}.source.commit`),
        tag: requiredString(sourceValue.tag, `${at}.source.tag`),
        ...(sourceValue.released === undefined ? {} : { released: requiredString(sourceValue.released, `${at}.source.released`) }),
      };
    } else throw new Error(`${at}.source.type unknown source type: ${sourceType}`);
    const site = isRecord(value.site) ? {
      page: typeof value.site.page === 'string' ? value.site.page : undefined,
      readme: typeof value.site.readme === 'string' ? value.site.readme : undefined,
      locales: isRecord(value.site.locales) ? {
        en: typeof value.site.locales.en === 'string' ? value.site.locales.en : undefined,
        nl: typeof value.site.locales.nl === 'string' ? value.site.locales.nl : undefined,
      } : undefined,
    } : {};
    const installation = isRecord(value.installation)
      ? value.installation.type === 'non-installable'
        ? (rejectUnknownKeys(value.installation, ['type'], `${at}.installation`), { type: 'non-installable' as const })
        : typeof value.installation.fallback === 'string'
          ? { fallback: value.installation.fallback }
          : {}
      : undefined;
    const install = typeof value.install === 'string' ? value.install : undefined;
    const brand = value.brand === undefined ? {} : { brand: loadBrand(value.brand, site.page && `https://aranea.dev/tools/${site.page}`, `${at}.brand`) };
    return { id: requiredString(value.id, `${at}.id`), kind, install, source, site, installation, ...brand };
  });
  if (raw.brands !== undefined && !Array.isArray(raw.brands)) throw new Error('brands must be an array');
  const brands = (raw.brands ?? []).map((value: unknown, index: number) => ({
    ...loadBrand(value, undefined, `brands[${index}]`),
    repository: requiredString(isRecord(value) ? value.repository : undefined, `brands[${index}].repository`),
  }));
  return { marketplace, brands, entries };
}

export function validateCatalog(catalog: Catalog, root: string): ValidationProblem[] {
  const problems: string[] = [];
  const ids = new Map<string, string>();
  const installs = new Map<string, string>();
  for (const entry of catalog.entries) {
    if (ids.has(entry.id)) problems.push(`${entry.id}.id duplicates ${ids.get(entry.id)}`); else ids.set(entry.id, entry.id);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(entry.id)) problems.push(`${entry.id}.id must be lowercase kebab-case`);
    if (!entry.site.page) problems.push(`${entry.id}.site.page is missing`);
    if (!entry.site.readme) problems.push(`${entry.id}.site.readme is missing`);
    if (entry.kind === 'site') {
      if (entry.install !== undefined) problems.push(`${entry.id}.install is not allowed for site-only entries`);
      if (entry.source.type !== 'site-only') problems.push(`${entry.id}.source must be site-only`);
      if (!entry.installation || !('type' in entry.installation) || entry.installation.type !== 'non-installable') problems.push(`${entry.id}.installation must be non-installable`);
      if (!entry.site.locales?.nl || !entry.site.locales.en) problems.push(`${entry.id}.site.locales must include Dutch and English routes`);
      else {
        // Aranea Desktop is no tool and has its own address on aranea.dev.
        const route = entry.site.page === 'desktop' ? '/desktop' : `/tools/${entry.site.page}`;
        if (entry.site.locales.nl !== `/nl${route}`) problems.push(`${entry.id}.site.locales.nl must be /nl${route}`);
        if (entry.site.locales.en !== route) problems.push(`${entry.id}.site.locales.en must be ${route}`);
      }
    } else {
      if (!entry.install) problems.push(`${entry.id}.install is missing`);
      else if (installs.has(entry.install)) problems.push(`${entry.id}.install duplicates ${installs.get(entry.install)}`); else installs.set(entry.install, entry.id);
      if (entry.install && !/^[a-z0-9][a-z0-9-]*$/.test(entry.install)) problems.push(`${entry.id}.install must be lowercase kebab-case`);
      if (entry.installation && 'type' in entry.installation && entry.installation.type === 'non-installable') problems.push(`${entry.id}.installation cannot be non-installable`);
      if (entry.kind === 'skill' && entry.source.type !== 'local') problems.push(`${entry.id}.kind skill requires local source`);
      if (entry.kind === 'plugin' && entry.source.type !== 'github') problems.push(`${entry.id}.kind plugin requires github source`);
    }
    if (entry.source.type === 'local') validateLocal(entry, root, problems);
    else if ('repository' in entry.source) validateGithub(entry, problems);
  }
  return problems;
}

function validateLocal(entry: CatalogEntry, root: string, problems: string[]) {
  const source = entry.source as LocalSource;
  const expectedPath = `plugins/${entry.id}`;
  if (source.path !== expectedPath) problems.push(`${entry.id}.source.path must be ${expectedPath}: ${source.path}`);
  const pluginFile = join(root, source.path, '.claude-plugin', 'plugin.json');
  if (!existsSync(pluginFile)) problems.push(`${entry.id}.source.path missing .claude-plugin/plugin.json: ${source.path}`);
  else {
    try {
      const metadata = JSON.parse(readFileSync(pluginFile, 'utf8')) as Record<string, unknown>;
      for (const field of ['name', 'description', 'version']) if (typeof metadata[field] !== 'string' || metadata[field] === '') problems.push(`${entry.id}.plugin.json ${field} must be a non-empty string`);
      if (metadata.name !== entry.install) problems.push(`${entry.id}.plugin.json name must be ${entry.install}`);
    } catch { problems.push(`${entry.id}.source.path plugin.json is invalid JSON: ${source.path}`); }
  }
  const skillFile = join(root, source.path, 'skills', entry.id, 'SKILL.md');
  if (!existsSync(skillFile)) problems.push(`${entry.id}.source.path missing skills/${entry.id}/SKILL.md: ${source.path}`);
  if (entry.site.readme && !/^https?:\/\//.test(entry.site.readme) && !existsSync(resolve(root, entry.site.readme))) problems.push(`${entry.id}.site.readme target does not exist: ${entry.site.readme}`);
}

function validateGithub(entry: CatalogEntry, problems: string[]) {
  const source = entry.source;
  if (!('repository' in source)) return;
  if (source.released !== undefined && !RELEASE_DATE.test(source.released)) {
    problems.push(`${entry.id}.source.released must be a date such as 2026-12-28`);
  }
  if (source.tag !== undefined && !RELEASE_TAG.test(source.tag)) {
    problems.push(`${entry.id}.source.tag must be a stable release tag`);
  }
  if (!REPOSITORY.test(source.repository)) problems.push(`${entry.id}.source.repository is not a GitHub owner/name: ${source.repository}`);
  if (!SHA.test(source.commit)) problems.push(`${entry.id}.source.commit must be a lowercase 40-character SHA`);
  if (entry.site.readme && !/^https?:\/\//.test(entry.site.readme)) problems.push(`${entry.id}.site.readme must be a URL for GitHub entries`);
}

export function readCatalog(root = process.cwd()): Catalog {
  return loadCatalog(readFileSync(join(root, 'catalog.yml'), 'utf8'));
}

if (process.argv[1]?.endsWith('catalog.ts')) {
  const root = process.cwd();
  const catalog = readCatalog(root);
  const problems = validateCatalog(catalog, root);
  if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; }
  else if (process.argv.includes('--generate')) {
    const { generateArtifacts } = await import('./generate.js');
    generateArtifacts(catalog, root);
    console.log(`Generated artifacts for ${catalog.entries.length} catalog entries.`);
  }
  else console.log(`Validated ${catalog.entries.length} catalog entries.`);
}
