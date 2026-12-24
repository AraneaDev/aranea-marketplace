import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const KIT = new URL('../ui-kit/', import.meta.url);
const PARTS = ['tokens.ts', 'colours.ts', 'cells.ts', 'parts.ts', 'paint.ts'];

/** The files each way of drawing needs. `pane` also serves Ink. */
const OUTPUTS = {
  pane: PARTS,
  ansi: [...PARTS, 'ansi.ts'],
  rust: ['generated/colours.rs'],
} as const;

export type Output = keyof typeof OUTPUTS;

const nameOf = (file: string): string => file.replace(/^.*\//u, '');

/** The files a kit folder was last given, or none. */
function listed(folder: string): string[] {
  const manifest = join(folder, 'kit.json');
  if (!existsSync(manifest)) return [];
  return Object.keys((JSON.parse(readFileSync(manifest, 'utf8')) as { files: Record<string, string> }).files);
}

/**
 * Copies the UI kit into a tool, with checksums and the script that checks them.
 *
 * The folder is the kit's own: with a file of the tool in it nothing is written.
 * @param repo The tool's repository.
 * @param folder The folder in it that holds the copy.
 * @param outputs What the tool draws with.
 */
export function syncUiKit(repo: string, folder: string, outputs: readonly Output[]): void {
  for (const output of outputs) {
    if (!Object.hasOwn(OUTPUTS, output)) throw new Error(`Unknown output "${output}". Choose from ${Object.keys(OUTPUTS).join(', ')}.`);
  }
  const files = [...new Set(outputs.flatMap((output) => OUTPUTS[output] as readonly string[]))];
  const target = join(repo, folder);
  mkdirSync(target, { recursive: true });
  const before = listed(target);
  const known = new Set(['kit.json', ...before, ...files.map(nameOf)]);
  const foreign = readdirSync(target).filter((name) => !known.has(name));
  if (foreign.length > 0) throw new Error(`${target} holds files that are not the kit's: ${foreign.join(', ')}`);

  const { version } = JSON.parse(readFileSync(new URL('tokens.json', KIT), 'utf8')) as { version: string };
  const sums: Record<string, string> = {};
  for (const file of files) {
    const text = `// AraneaDev UI kit ${version}, a copy from aranea-marketplace/ui-kit. Do not edit it here.\n${readFileSync(new URL(file, KIT), 'utf8')}`;
    writeFileSync(join(target, nameOf(file)), text);
    sums[nameOf(file)] = createHash('sha256').update(text).digest('hex');
  }
  for (const name of before) if (!Object.hasOwn(sums, name)) rmSync(join(target, name), { force: true });
  writeFileSync(join(target, 'kit.json'), `${JSON.stringify({ version, outputs, files: sums }, null, 2)}\n`);
  mkdirSync(join(repo, 'scripts'), { recursive: true });
  copyFileSync(new URL('check-ui-kit.mjs', KIT), join(repo, 'scripts/check-ui-kit.mjs'));
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [repo, folder, ...outputs] = process.argv.slice(2);
  if (repo === undefined || folder === undefined || outputs.length === 0) {
    console.error('Usage: npm run sync:ui-kit -- <repository> <folder> <pane|ansi|rust>...');
    process.exit(1);
  }
  syncUiKit(repo, folder, outputs as Output[]);
  console.log(`UI kit written to ${join(repo, folder)}`);
}
