import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const KIT = new URL('../ui-kit/', import.meta.url);
const PARTS = ['tokens.ts', 'colours.ts', 'cells.ts', 'parts.ts', 'paint.ts'];

/** The files each way of drawing needs. */
const OUTPUTS = {
  pane: [...PARTS, 'look.ts'],
  ink: PARTS,
  colours: ['tokens.ts', 'colours.ts'],
  ansi: [...PARTS, 'ansi.ts'],
  svg: ['cells.ts', 'svg.ts'],
  rust: ['generated/colours.rs'],
} as const;

export type Output = keyof typeof OUTPUTS;

export interface SyncOptions {
  /** `js` writes `./paint.js` in imports, for a tool that Node runs. A hooks module and a bundler take them without. */
  imports?: 'plain' | 'js';
  /** Reads a file of the kit. For tests. */
  read?: (file: string) => string;
}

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
 * @param options How the copy is written.
 */
export function syncUiKit(repo: string, folder: string, outputs: readonly Output[], options: SyncOptions = {}): void {
  const { imports = 'plain', read = (file: string) => readFileSync(new URL(file, KIT), 'utf8') } = options;
  for (const output of outputs) {
    if (!Object.hasOwn(OUTPUTS, output)) throw new Error(`Unknown output "${output}". Choose from ${Object.keys(OUTPUTS).join(', ')}.`);
  }
  const files = [...new Set(outputs.flatMap((output) => OUTPUTS[output] as readonly string[]))];
  const target = join(repo, folder);
  mkdirSync(target, { recursive: true });
  const before = listed(target);
  const known = new Set(before.length > 0 ? ['kit.json', ...before] : []);
  const foreign = readdirSync(target).filter((name) => !known.has(name));
  if (foreign.length > 0) throw new Error(`${target} holds files that are not the kit's: ${foreign.join(', ')}`);

  const { version } = JSON.parse(readFileSync(new URL('tokens.json', KIT), 'utf8')) as { version: string };
  const sums: Record<string, string> = {};
  for (const file of files) {
    const source = read(file).replaceAll('\r\n', '\n');
    const text = `// AraneaDev UI kit ${version}, a copy from aranea-marketplace/ui-kit. Do not edit it here.\n${imports === 'js' ? source.replace(/from '(\.\/[\w-]+)'/gu, "from '$1.js'") : source}`;
    writeFileSync(join(target, nameOf(file)), text);
    sums[nameOf(file)] = createHash('sha256').update(text).digest('hex');
  }
  for (const name of before) if (!Object.hasOwn(sums, name)) rmSync(join(target, name), { force: true });
  writeFileSync(join(target, 'kit.json'), `${JSON.stringify({ version, outputs, imports, files: sums }, null, 2)}\n`);
  mkdirSync(join(repo, 'scripts'), { recursive: true });
  copyFileSync(new URL('check-ui-kit.mjs', KIT), join(repo, 'scripts/check-ui-kit.mjs'));
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const [repo, folder, ...outputs] = args.filter((arg) => arg !== '--js');
  if (repo === undefined || folder === undefined || outputs.length === 0) {
    console.error('Usage: npm run sync:ui-kit -- <repository> <folder> <pane|ink|colours|ansi|svg|rust>... [--js]');
    process.exit(1);
  }
  syncUiKit(repo, folder, outputs as Output[], { imports: args.includes('--js') ? 'js' : 'plain' });
  console.log(`UI kit written to ${join(repo, folder)}`);
}
