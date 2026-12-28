import { existsSync, readFileSync } from 'node:fs';
import { MOMENTS } from './schema.js';
import type { Catalog, MenuGroup, MenuTool, Moment } from './schema.js';

const MARKS = new URL('../doc-kit/marks/', import.meta.url);

// The mark travels inside the menu: aranea.dev does not let another site load its images.
function markOf(id: string): string {
  const file = new URL(`${id}.svg`, MARKS);
  if (!existsSync(file)) throw new Error(`${id} needs doc-kit/marks/${id}.svg for the tools menu.`);
  return `data:image/svg+xml,${encodeURIComponent(readFileSync(file, 'utf8').replaceAll('\r\n', '\n').trim())}`;
}

/** The menu of every documentation site: each tool with a page on aranea.dev/tools, by the moment you need it. */
export function generateToolsMenu(catalog: Catalog): MenuGroup[] {
  const tools: Array<MenuTool & { moment: Moment }> = [];
  for (const { id, brand } of catalog.entries) {
    if (brand === undefined || brand.menu === false || !brand.page.includes('/tools/')) continue;
    if (brand.moment === undefined) throw new Error(`${id} needs a brand.moment for the tools menu, or menu: false.`);
    tools.push({ moment: brand.moment, name: brand.name, promise: brand.promise, href: brand.docs ?? brand.page, mark: markOf(id) });
  }
  tools.sort((a, b) => a.name.localeCompare(b.name));
  return Object.entries(MOMENTS).map(([key, title]) => ({
    title, tools: tools.filter(({ moment }) => moment === key).map(({ moment: _, ...tool }) => tool),
  })).filter((group) => group.tools.length > 0);
}
