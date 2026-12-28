import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { brandOf, syncDocKit } from '../../src/sync-doc-kit.js'
import { loadCatalog } from '../../src/catalog.js'

const catalog = loadCatalog(readFileSync('catalog.yml', 'utf8'))
const minos = brandOf(catalog, 'AraneaDev/minos')
const MARK = '<svg viewBox="0 0 64 64"><title>Minos</title><path d="M10 8H24M4 17H30" fill="none" stroke="#3bff9e" stroke-width="4"/></svg>'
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
const edit = (file: string, from: string, to: string) => {
  const text = readFileSync(at(file), 'utf8')
  expect(text).toContain(from)
  writeFileSync(at(file), text.replace(from, to))
}
const check = () => spawnSync(process.execPath, [at('scripts/check-doc-kit.mjs')], { cwd: repo, encoding: 'utf8' })

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'doc-kit-'))
  for (const dir of ['docs/media', 'website/.vitepress']) mkdirSync(at(dir), { recursive: true })
  writeFileSync(at('docs/media/mark.svg'), MARK)
  writeFileSync(at('README.md'), README)
  writeFileSync(at('LICENSE'), 'MIT')
  syncDocKit(repo, minos, catalog)
})
afterEach(() => { rmSync(repo, { recursive: true, force: true }) })

describe('syncDocKit', () => {
  it('writes the banner, the README parts, the site and a check that passes', () => {
    expect(readdirSync(at('docs/media')).sort()).toEqual(['banner-light.svg', 'banner.svg', 'mark.svg'])
    expect(existsSync(at('docs/public/og-image.png'))).toBe(true)
    expect(readdirSync(at('website/kit'))).toEqual(expect.arrayContaining(['define-docs.mjs', 'hero.svg', 'lost.svg', 'mark.svg', 'site.json', 'style.css', 'theme.mjs']))
    expect(check()).toMatchObject({ status: 0, stderr: '' })
  })

  it('tells the site its branch only when that is not main', () => {
    const branch = () => JSON.parse(readFileSync(at('website/kit/site.json'), 'utf8')).branch
    expect(branch()).toBeUndefined()
    syncDocKit(repo, { ...minos, branch: 'master' }, catalog)
    expect(branch()).toBe('master')
    expect(readFileSync(at('README.md'), 'utf8')).toContain('?branch=master')
  })

  it('changes nothing the second time', () => {
    const files = ['README.md', 'docs/media/banner.svg', 'docs/public/og-image.png', '.github/doc-kit.json']
    const before = files.map((f) => readFileSync(at(f)))
    syncDocKit(repo, minos, catalog)
    expect(files.map((f) => readFileSync(at(f)))).toEqual(before)
  })

  it('leaves out the site when the repository has none', () => {
    rmSync(at('website'), { recursive: true })
    syncDocKit(repo, minos, catalog)
    expect(existsSync(at('website'))).toBe(false)
    expect(check().status).toBe(0)
  })

  it('refuses a kit folder that holds a file of the tool', () => {
    writeFileSync(at('website/kit/mine.css'), '')
    expect(() => syncDocKit(repo, minos, catalog)).toThrow(/mine\.css/u)
  })
})

describe('the check in a tool', () => {
  it.each([
    ['an edited banner', () => edit('docs/media/banner.svg', '<title>', '<title>Better '), /banner\.svg was changed/u],
    ['an edited top', () => edit('README.md', '[Install](#install)', '[Setup](#install)'), /top of README\.md/u],
    ['an edited end', () => edit('README.md', 'See the other', 'See some other'), /end of README\.md/u],
    ['a changed kit file', () => edit('website/kit/style.css', ':root', ':host'), /style\.css was changed/u],
    ['a file added to the kit', () => writeFileSync(at('website/kit/mine.css'), ''), /mine\.css is not part/u],
    ['a missing Install section', () => edit('README.md', '## Install', '## Setup'), /"## Install"/u],
    ['no section after Install', () => edit('README.md', '## Trace an edit', '### Trace an edit'), /after Install/u],
    ['no picture', () => edit('README.md', '![A session](docs/images/session.svg)', ''), /picture/u],
    ['no text before the picture', () => edit('README.md', 'Minos connects a prompt to the edits that followed it.', ''), /paragraph/u],
  ])('notices %s', (_, change, message) => {
    change()
    const { status, stderr } = check()
    expect(stderr).toMatch(message)
    expect(status).toBe(1)
  })

  it('does not mind Windows line endings, or a heading inside a code block', () => {
    edit('README.md', 'Run this.', 'Run this.\n\n```md\n## Not a section\n```')
    writeFileSync(at('README.md'), readFileSync(at('README.md'), 'utf8').replaceAll('\n', '\r\n'))
    expect(check()).toMatchObject({ status: 0, stderr: '' })
  })
})

describe('the brands in the catalog', () => {
  it('are found by repository, whatever its capitals, and the marketplace has one too', () => {
    expect(brandOf(catalog, 'araneadev/nekyia').name).toBe('Nekyia')
    expect(brandOf(catalog, 'AraneaDev/aranea-marketplace').name).toBe('Aranea marketplace')
    expect(() => brandOf(catalog, 'AraneaDev/unknown')).toThrow(/catalog\.yml/u)
  })

  it('stay out of what Claude Code reads, and reach the feed only in its menu', () => {
    expect(readFileSync('generated/marketplace.json', 'utf8')).not.toContain('promise')
    const { menu, ...feed } = JSON.parse(readFileSync('generated/site-feed.json', 'utf8'))
    expect(JSON.stringify(feed)).not.toContain('promise')
    expect(JSON.stringify(menu)).toContain('promise')
  })
})
