import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { parse } from 'yaml';
import { loadCatalog } from '../src/catalog.js';

const read = (file: string) => readFileSync(file, 'utf8');
const skills = loadCatalog(read('catalog.yml')).entries.filter(entry => entry.kind === 'skill');

it('exports exactly the standalone skills for agy', () => {
  expect(readdirSync('antigravity').sort()).toEqual(skills.map(entry => entry.id).sort());
});

for (const { id } of skills) {
  it(`${id} keeps native agent roles and the complete procedure in sync`, () => {
    const dir = join('antigravity', id);
    const claude = join('plugins', id);
    const manifest = JSON.parse(read(join(dir, '.antigravity-plugin/plugin.json')));
    expect(manifest.name).toBe(id);
    expect(manifest.version).toBe(JSON.parse(read(join(claude, '.claude-plugin/plugin.json'))).version);
    const root = join('skills', id);
    const skill = read(join(dir, root, 'SKILL.md'));
    expect(Buffer.byteLength(skill)).toBeLessThan(24000);
    const procedure = skill.includes('references/procedure.md')
      ? read(join(dir, root, 'references/procedure.md')) : skill;
    expect(procedure).toContain(read(join(claude, root, 'SKILL.md')).split('---\n').slice(2).join('---\n').trim());
    const roles = readdirSync(join(dir, 'agents')).sort();
    expect(roles).toEqual(readdirSync(join(claude, 'agents')).sort());
    for (const role of roles) {
      const file = read(join(dir, 'agents', role));
      expect(parse(file.split('---\n')[1])).toMatchObject({
        subagent: true, mainAgent: false, tools: ['read_file', 'send_message'], commandExecutionPolicy: 'off',
      });
      expect(file).toContain(read(join(claude, root, 'references/agents', role)));
    }
  });
}
