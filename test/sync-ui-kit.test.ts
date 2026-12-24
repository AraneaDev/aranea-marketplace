import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { syncUiKit } from '../src/sync-ui-kit.js';

let repo: string;
beforeEach(() => { repo = mkdtempSync(join(tmpdir(), 'ui-kit-')); });
afterEach(() => { rmSync(repo, { recursive: true, force: true }); });

const check = (folder = 'hooks/kit') => spawnSync(process.execPath, [join(repo, 'scripts/check-ui-kit.mjs'), folder], { cwd: repo, encoding: 'utf8' });

describe('syncUiKit', () => {
  it('copies what a pane needs, marked as a copy, and the check passes', () => {
    syncUiKit(repo, 'hooks/kit', ['pane']);
    expect(readdirSync(join(repo, 'hooks/kit')).sort()).toEqual(['cells.ts', 'colours.ts', 'kit.json', 'paint.ts', 'parts.ts', 'tokens.ts']);
    expect(readFileSync(join(repo, 'hooks/kit/parts.ts'), 'utf8')).toMatch(/^\/\/ AraneaDev UI kit 0\.1\.0.*do not edit/iu);
    expect(check()).toMatchObject({ status: 0 });
  });

  it('gives a plain terminal its own output, and a Rust app only the colours', () => {
    syncUiKit(repo, 'src/kit', ['ansi']);
    expect(readdirSync(join(repo, 'src/kit'))).toContain('ansi.ts');
    syncUiKit(repo, 'src/tui', ['rust']);
    expect(readdirSync(join(repo, 'src/tui')).sort()).toEqual(['colours.rs', 'kit.json']);
    expect(check('src/tui').status).toBe(0);
  });

  it('changes nothing the second time, and takes away what is no longer needed', () => {
    syncUiKit(repo, 'hooks/kit', ['pane', 'ansi']);
    syncUiKit(repo, 'hooks/kit', ['pane']);
    const before = readdirSync(join(repo, 'hooks/kit')).map((f) => [f, readFileSync(join(repo, 'hooks/kit', f), 'utf8')]);
    expect(before.map(([f]) => f)).not.toContain('ansi.ts');
    syncUiKit(repo, 'hooks/kit', ['pane']);
    expect(readdirSync(join(repo, 'hooks/kit')).map((f) => [f, readFileSync(join(repo, 'hooks/kit', f), 'utf8')])).toEqual(before);
  });

  it('refuses an output it does not know, and a folder with files of the tool', () => {
    expect(() => syncUiKit(repo, 'hooks/kit', ['web' as 'pane'])).toThrow(/web/u);
    writeFileSync(join(repo, 'own.ts'), 'mine');
    expect(() => syncUiKit(repo, '.', ['pane'])).toThrow(/own\.ts/u);
    expect(readFileSync(join(repo, 'own.ts'), 'utf8')).toBe('mine');
  });
});

describe('the check in a tool', () => {
  beforeEach(() => syncUiKit(repo, 'hooks/kit', ['pane']));

  it.each([
    ['changed', () => writeFileSync(join(repo, 'hooks/kit/parts.ts'), `${readFileSync(join(repo, 'hooks/kit/parts.ts'), 'utf8')} `), 'parts.ts'],
    ['missing', () => rmSync(join(repo, 'hooks/kit/cells.ts')), 'cells.ts'],
    ['extra', () => writeFileSync(join(repo, 'hooks/kit/more.ts'), ''), 'more.ts'],
  ] as const)('names a file that is %s', (_, change, file) => {
    change();
    const result = check();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(file);
  });

  it('fails when there is no kit at all', () => {
    expect(check('nowhere').status).toBe(1);
  });
});
