import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { generateArtifacts, generateMarketplace, generateSiteFeed, validateMarketplaceManifest } from '../src/generate.js';
import { readCatalog } from '../src/catalog.js';
import type { Catalog } from '../src/schema.js';

const catalog: Catalog = {
  marketplace: 'aranea',
  entries: [
    { id: 'zeta', kind: 'plugin', install: 'zeta', source: { type: 'github', repository: 'AraneaDev/zeta', commit: '0123456789abcdef0123456789abcdef01234567' }, site: { page: 'zeta', readme: 'https://github.com/AraneaDev/zeta#readme' } },
    { id: 'alpha', kind: 'skill', install: 'alpha', source: { type: 'local', path: 'plugins/alpha' }, site: { page: 'alpha', readme: 'skills/alpha/SKILL.md' } },
  ],
};
const projectRoot = fileURLToPath(new URL('..', import.meta.url));

describe('catalog generation', () => {
  it('generates deterministic Claude sources, cloning GitHub entries over HTTPS', () => {
    expect(generateMarketplace(catalog)).toEqual({
      $schema: 'https://anthropic.com/claude-code/marketplace.schema.json',
      name: 'aranea',
      owner: { name: 'AraneaDev' },
      metadata: { description: 'Aranea first-party plugins and skills' },
      plugins: [
        { name: 'alpha', source: './plugins/alpha' },
        { name: 'zeta', source: { source: 'url', url: 'https://github.com/AraneaDev/zeta.git', sha: '0123456789abcdef0123456789abcdef01234567' } },
      ],
    });
  });

  it('generates site metadata, locale mappings, pins, URL, and install variants', () => {
    const feed = generateSiteFeed(catalog);
    expect(feed.marketplaceUrl).toBe('https://github.com/AraneaDev/aranea-marketplace');
    expect(feed.manifestUrl).toBe('https://raw.githubusercontent.com/AraneaDev/aranea-marketplace/main/generated/marketplace.json');
    expect(feed.feedUrl).toBe('https://raw.githubusercontent.com/AraneaDev/aranea-marketplace/main/generated/site-feed.json');
    expect(feed.entries.map(({ id }) => id)).toEqual(['alpha', 'zeta']);
    expect(feed.entries[0]).toMatchObject({
      id: 'alpha',
      display: { page: 'alpha', readme: 'skills/alpha/SKILL.md' },
      version: {},
      locales: { nl: '/nl/skills/alpha', en: '/skills/alpha' },
      installation: { marketplace: 'claude plugin install alpha@aranea' },
    });
    expect(feed.entries[1].version).toEqual({ pin: '0123456789abcdef0123456789abcdef01234567' });
  });

  it('includes site-only detail pages in the feed but excludes them from Claude and README output', () => {
    const withSiteOnly = {
      ...catalog,
      entries: [
        ...catalog.entries,
        {
          id: 'argos-mcp',
          kind: 'site',
          source: { type: 'site-only' },
          site: {
            page: 'argos-mcp',
            readme: 'https://github.com/AraneaDev/Argos-MCP#readme',
            locales: { nl: '/nl/tools/argos-mcp', en: '/tools/argos-mcp' },
          },
          installation: { type: 'non-installable' },
        },
      ],
    } as Catalog;

    expect(generateMarketplace(withSiteOnly).plugins.map(({ name }) => name)).toEqual(['alpha', 'zeta']);
    expect(generateSiteFeed(withSiteOnly).entries).toContainEqual(expect.objectContaining({
      id: 'argos-mcp',
      kind: 'site',
      source: { type: 'site-only' },
      locales: { nl: '/nl/tools/argos-mcp', en: '/tools/argos-mcp' },
      installation: { type: 'non-installable' },
    }));

    const root = mkdtempSync(join(tmpdir(), 'aranea-site-only-artifacts-'));
    try {
      const artifacts = generateArtifacts(withSiteOnly, root);
      expect(artifacts.readmeSnippets).not.toHaveProperty('argos-mcp');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('publishes all current site-only tool routes without marketplace installation commands', () => {
    const published = readCatalog(projectRoot);
    const feed = generateSiteFeed(published);
    const ids = ['aranea-desktop', 'argos', 'chaos-mcp', 'daedalus', 'knossos', 'mcp-observatory', 'phrourion', 'theoros', 'theseus'];
    const siteEntries = feed.entries.filter((entry) => entry.kind === 'site');

    expect(siteEntries.map((entry) => entry.id)).toEqual(ids);
    for (const id of ids) {
      const route = id === 'aranea-desktop' ? '/desktop' : `/tools/${id}`;
      expect(siteEntries).toContainEqual(expect.objectContaining({
        id,
        source: { type: 'site-only' },
        locales: { nl: `/nl${route}`, en: route },
        installation: { type: 'non-installable' },
      }));
    }
    expect(generateMarketplace(published).plugins.map(({ name }) => name)).not.toEqual(expect.arrayContaining(ids));
  });

  it('keeps repeated generation byte-identical', () => {
    expect(JSON.stringify(generateMarketplace(catalog))).toBe(JSON.stringify(generateMarketplace(catalog)));
    expect(JSON.stringify(generateSiteFeed(catalog))).toBe(JSON.stringify(generateSiteFeed(catalog)));
  });

  it('writes byte-identical artifacts on repeated generation', () => {
    const root = mkdtempSync(join(tmpdir(), 'aranea-artifacts-'));
    try {
      generateArtifacts(catalog, root);
      const first = ['marketplace.json', 'site-feed.json', 'readme-snippets.json']
        .map((name) => readFileSync(join(root, 'generated', name)));
      generateArtifacts(catalog, root);
      const second = ['marketplace.json', 'site-feed.json', 'readme-snippets.json']
        .map((name) => readFileSync(join(root, 'generated', name)));
      expect(second.map((value, index) => value.equals(first[index]))).toEqual([true, true, true]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('validates the generated manifest fixture and local plugin layout', () => {
    const root = mkdtempSync(join(tmpdir(), 'aranea-manifest-'));
    try {
      mkdirSync(join(root, 'plugins/alpha/.claude-plugin'), { recursive: true });
      mkdirSync(join(root, 'plugins/alpha/skills/alpha'), { recursive: true });
      writeFileSync(join(root, 'plugins/alpha/.claude-plugin/plugin.json'), JSON.stringify({ name: 'alpha', description: 'Alpha skill plugin', version: '0.1.0' }));
      writeFileSync(join(root, 'plugins/alpha/skills/alpha/SKILL.md'), '# alpha');
      expect(validateMarketplaceManifest(generateMarketplace(catalog), root)).toEqual([]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('rejects malformed local layouts and unpinned GitHub sources', () => {
    const root = mkdtempSync(join(tmpdir(), 'aranea-manifest-invalid-'));
    try {
      const localProblems = validateMarketplaceManifest({
        ...generateMarketplace(catalog),
        plugins: [{ name: 'alpha', source: './plugins/alpha' }],
      }, root);
      expect(localProblems.join('\n')).toMatch(/plugin\.json|SKILL\.md/);
      const githubProblems = validateMarketplaceManifest({
        ...generateMarketplace(catalog),
        plugins: [{ name: 'zeta', source: { source: 'url', url: 'https://github.com/AraneaDev/zeta.git', sha: 'main' } }],
      }, root);
      expect(githubProblems.join('\n')).toMatch(/40-character SHA/);
      const sshProblems = validateMarketplaceManifest({
        ...generateMarketplace(catalog),
        plugins: [{ name: 'zeta', source: { source: 'url', url: 'git@github.com:AraneaDev/zeta.git', sha: '0123456789abcdef0123456789abcdef01234567' } }],
      }, root);
      expect(sshProblems.join('\n')).toMatch(/HTTPS GitHub URL/);
      const shorthandProblems = validateMarketplaceManifest({
        ...generateMarketplace(catalog),
        plugins: [{ name: 'zeta', source: { source: 'github', repo: 'AraneaDev/zeta', sha: '0123456789abcdef0123456789abcdef01234567' } }],
      }, root);
      expect(shorthandProblems.join('\n')).toMatch(/source\.source must be url/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('installs only the named directory of a repository when an entry has a path', () => {
    const published = readCatalog(projectRoot);
    const entry = published.entries.find(({ id }) => id === 'nekyia')!;
    const manifest = generateMarketplace(published);
    const plugin = manifest.plugins.find(({ name }) => name === 'nekyia')!;
    expect(entry.source).toMatchObject({ type: 'github', path: 'skills/nekyia' });
    expect(plugin.source).toEqual({
      source: 'git-subdir',
      url: 'https://github.com/AraneaDev/Nekyia.git',
      path: 'skills/nekyia',
      sha: (entry.source as { commit: string }).commit,
    });
    expect(validateMarketplaceManifest(manifest, projectRoot)).toEqual([]);
    for (const path of ['/etc', '../other', 'skills/../..', 'skills//x', '']) {
      const wrong = { ...manifest, plugins: [{ name: 'nekyia', source: { ...(plugin.source as object), path } }] };
      expect(validateMarketplaceManifest(wrong, projectRoot)).toEqual([expect.stringContaining('source.path')]);
    }
  });

  it('uses the explicit contract fixture to reject extra and malformed shapes', () => {
    const root = mkdtempSync(join(tmpdir(), 'aranea-manifest-contract-'));
    try {
      const manifest = generateMarketplace(catalog);
      expect(validateMarketplaceManifest({ ...manifest, extra: true }, root).join('\n')).toMatch(/top-level property.*extra/);
      expect(validateMarketplaceManifest({
        ...manifest,
        plugins: [{ name: 'zeta', source: { source: 'url', url: 'https://github.com/AraneaDev/zeta.git', sha: '0123456789abcdef0123456789abcdef01234567', extra: true } }],
      }, root).join('\n')).toMatch(/source has unexpected/);
      expect(validateMarketplaceManifest({
        ...manifest,
        plugins: [{ name: 'alpha', source: './plugins/alpha/skills/alpha' }],
      }, root).join('\n')).toMatch(/plugin\.json|SKILL\.md/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('validates the checkout when invoked from another working directory', () => {
    const externalDirectory = mkdtempSync(join(tmpdir(), 'aranea-manifest-cwd-'));
    try {
      expect(() => execFileSync(
        process.execPath,
        [join(projectRoot, 'node_modules', '.bin', 'tsx'), join(projectRoot, 'src', 'validate-generated.ts')],
        { cwd: externalDirectory, stdio: 'pipe' },
      )).not.toThrow();
    } finally {
      rmSync(externalDirectory, { recursive: true, force: true });
    }
  });
});

it('publishes the matching release and repository for every tracked tool', () => {
  const catalog = readCatalog(projectRoot);
  const feed = generateSiteFeed(catalog);
  for (const { id, source } of catalog.entries) {
    const { version, links } = feed.entries.find(entry => entry.id === id) ?? {};
    if ('commit' in source) {
      expect(version).toEqual({ tag: source.tag, pin: source.commit, released: source.released });
      expect(version?.released).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(links?.repository).toBe(`https://github.com/${source.repository}`);
      expect(version?.tag).toMatch(/^v?\d+\.\d+\.\d+$/);
    } else {
      expect(version).toEqual({});
      expect(links).toBeUndefined();
    }
  }
});
