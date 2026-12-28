import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../src/catalog.js';
import type { Brand, Catalog } from '../src/schema.js';
import { generateToolsMenu } from '../src/tools-menu.js';

const brand: Brand = { name: 'Argos', promise: 'P', mark: 'm.svg', page: 'https://aranea.dev/tools/argos', moment: 'build' };
const catalog = (over: Partial<Brand>, id = 'argos'): Catalog => ({
  marketplace: 'aranea',
  entries: [{ id, kind: 'site', source: { type: 'site-only' }, site: {}, brand: { ...brand, ...over } }],
});

describe('the tools menu', () => {
  it('groups the tools by moment and by name, each with its mark', () => {
    const menu = generateToolsMenu(loadCatalog(readFileSync('catalog.yml', 'utf8')));
    expect(menu.map(({ title }) => title)).toEqual(['Before you install', 'Before the agent starts', 'While it builds', 'Before you merge', 'Once it is live']);
    for (const { tools } of menu) {
      expect(tools.map(({ name }) => name)).toEqual(tools.map(({ name }) => name).sort());
      for (const { mark, href } of tools) {
        expect(decodeURIComponent(mark)).toMatch(/^data:image\/svg\+xml,<svg/u);
        expect(href).toMatch(/^https:/u);
      }
    }
  });

  it('links to the documentation, or else to the page on aranea.dev', () => {
    expect(generateToolsMenu(catalog({ docs: 'https://argos.aranea.dev' }))[0].tools[0].href).toBe('https://argos.aranea.dev');
    expect(generateToolsMenu(catalog({}))[0].tools[0].href).toBe('https://aranea.dev/tools/argos');
  });

  it('leaves out a tool that opts out, and what is not a tool', () => {
    expect(generateToolsMenu(catalog({ menu: false }))).toEqual([]);
    expect(generateToolsMenu(catalog({ page: 'https://aranea.dev/desktop' }))).toEqual([]);
  });

  it('asks for the moment and the mark of a new tool', () => {
    expect(() => generateToolsMenu(catalog({ moment: undefined }))).toThrow(/argos needs a brand\.moment/u);
    expect(() => generateToolsMenu(catalog({}, 'new-tool'))).toThrow(/doc-kit\/marks\/new-tool\.svg/u);
  });
});
