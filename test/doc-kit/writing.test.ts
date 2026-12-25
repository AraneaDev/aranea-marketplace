import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { loadCatalog } from '../../src/catalog.js'
import { brandOf, syncDocKit } from '../../src/sync-doc-kit.js'

const catalog = loadCatalog(readFileSync('catalog.yml', 'utf8'))
const README = `<!-- aranea-top:start -->
<!-- aranea-top:end -->

Minos connects a prompt to the edits that followed it.

![A session](docs/images/session.svg)

## Install

Run this.

## Trace an edit

Do that.

<!-- aranea-end:start -->
<!-- aranea-end:end -->
`

let repo: string
const at = (file: string) => join(repo, file)
const check = () => spawnSync(process.execPath, [at('scripts/check-doc-kit.mjs')], { cwd: repo, encoding: 'utf8' })
/** Puts a text on a page of the site and gives what the check says about it. */
const says = (text: string) => {
  writeFileSync(at('docs/guide.md'), `# Guide\n\n${text}\n`)
  return check()
}

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'writing-'))
  for (const dir of ['docs/media', 'website/.vitepress']) mkdirSync(at(dir), { recursive: true })
  writeFileSync(at('docs/media/mark.svg'), '<svg viewBox="0 0 64 64"><title>Minos</title><path d="M10 8H24" fill="none" stroke="#3bff9e" stroke-width="4"/></svg>')
  writeFileSync(at('README.md'), README)
  writeFileSync(at('LICENSE'), 'MIT')
  writeFileSync(at('docs/README.md'), '# Minos\n\n- [Guide](guide.md): how it works\n')
  writeFileSync(at('docs/guide.md'), '# Guide\n')
  syncDocKit(repo, brandOf(catalog, 'AraneaDev/minos'), catalog)
})
afterEach(() => { rmSync(repo, { recursive: true, force: true }) })

describe('the writing check', () => {
  it.each([
    ['we', 'First we read the file.', /"we"/u],
    ['our', 'This is one of our tools.', /"our"/u],
    ['not just', 'It is not just a log, but a ledger.', /not just/u],
    ['a pivot', 'That is not a preference, it is what readers need.', /That is not a preference, it is/u],
    ['a pivot in two sentences', "This isn't a log. It's a ledger.", /This isn't a log\. It's/u],
    ['a frank opener', 'To be honest, this is slow.', /To be honest/u],
    ['a pointer back', 'Read that again.', /Read that again/u],
    ['a throat-clearer', "It's worth noting that this is slow.", /worth noting/u],
    ['a drumroll', "Here's the thing: it is slow.", /Here's the thing/u],
    ['hype', 'A seamless way to leverage your logs.', /seamless[\s\S]*leverage/u],
    ['a phrase that wraps', 'This is worth\nnoting for setup.', /worth noting/u],
    ['a pivot that wraps', 'That is not a preference,\nit is what readers need.', /preference, it is/u],
    ['a dash at the end of a line', 'It is slow —\nbut it works.', /slow — but/u],
    ['prose after an inch mark', 'A 12" screen. We use a "wide" one.', /"We"/u],
    ['an em dash', 'It is slow — but it works.', /It is slow — but it works/u],
  ])('refuses %s', (_, text, message) => {
    const result = says(text)
    expect(result.status).toBe(1)
    expect(result.stderr).toMatch(message)
    expect(result.stderr).toContain('docs/guide.md:3')
    expect(result.stderr).toContain('https://ui-kit.aranea.dev/writing.html')
  })

  it.each([
    ['code', 'Run `we — our` or:\n\n```sh\necho "we leverage — our"\n```'],
    ['a quotation', 'Ask "what did we decide?" in the session.\n\n> We decided — together.'],
    ['a quotation that goes on without a mark', '> The user said:\nwe use our data'],
    ['a list after a dash cell', '| `a` | — |\n| — | `b` |'],
    ['a heading with its text right below it', '## Read this\nAgain, use the default settings.'],
    ['a table cell without a value', '| Name | Default |\n| --- | --- |\n| `a` | — |'],
    ['the country', 'Orders from the US are counted.'],
    ['a plain negation', 'Failed runs do not stop the scan; they are counted. It is not a server. Check the lines and not only the branches.'],
    ['a word with a technical meaning', 'Unlock the vault. Check the package you actually installed.'],
    ['an address', 'See [the page](https://example.com/our-seamless-page).'],
  ])('accepts %s', (_, text) => {
    expect(says(text)).toMatchObject({ status: 0, stderr: '' })
  })

  it('reads on after a comment with half a code block in it', () => {
    expect(says('Text.\n\n<!--\n```sh\n-->\n\nWe use this.\n\n```sh\necho ok\n```').stderr).toContain('docs/guide.md:9: "We"')
  })

  it('reads the pages of a folder that is written another way', () => {
    const site = JSON.parse(readFileSync(at('website/kit/site.json'), 'utf8'))
    for (const folder of ['docs/', './docs']) {
      writeFileSync(at('website/kit/site.json'), JSON.stringify({ ...site, folder }))
      expect(says('We use this.').stderr).toContain('docs/guide.md:3: "We"')
    }
  })

  it('names the line where a wrapped phrase starts', () => {
    expect(says('First line.\nThis is worth\n  noting.').stderr).toContain('docs/guide.md:4: "worth noting"')
  })

  it('reads the README, and leaves out a page that is not in the index', () => {
    writeFileSync(at('docs/draft.md'), 'We leverage this.\n')
    expect(check().status).toBe(0)
    writeFileSync(at('README.md'), readFileSync(at('README.md'), 'utf8').replace('Do that.', 'Now we do that.'))
    expect(check().stderr).toMatch(/README\.md:\d+: "we"/u)
  })

  it('holds for the manual itself', () => {
    expect(spawnSync(process.execPath, ['doc-kit/check-doc-kit.mjs'], { cwd: resolve('.'), encoding: 'utf8' })).toMatchObject({ status: 0, stderr: '' })
  })
})
