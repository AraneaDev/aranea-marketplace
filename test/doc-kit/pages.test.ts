import { describe, expect, it } from 'vitest'

// @ts-expect-error The site kit is plain JavaScript, because a site has no TypeScript.
import { describePage, llms, markdownOf, readIndex } from '../../doc-kit/site/pages.mjs'

const site = { name: 'Minos', promise: 'See the edits that disappeared from the diff.', docs: 'https://minos.aranea.dev', repository: 'https://github.com/AraneaDev/minos', folder: 'docs' }

describe('the description of a page', () => {
  it('is its first paragraph as plain text', () => {
    expect(describePage('# Undone edits\n\n<!-- note -->\n\n![A picture](a.svg)\n\nMinos marks an edit as **undone** when [a later one](x.md) removes `it`.\n\nMore.')).toBe('Minos marks an edit as undone when a later one removes it.')
  })

  it('ends at a word when it is long, and is nothing without a paragraph', () => {
    const long = describePage(`# A\n\n${'word '.repeat(80)}`)!
    expect(long.length).toBeLessThanOrEqual(160)
    expect(long).toMatch(/word…$/u)
    expect(describePage('# A\n\n- one\n- two\n\n```\ncode\n```')).toBeUndefined()
  })

  it('does not stop at a colon that announces a list', () => {
    expect(describePage('# A\n\nIt needs Bun. Run this:\n\n```sh\nx\n```')).toBe('It needs Bun.')
    expect(describePage('# A\n\nThree shapes:\n\n- one\n\nA later edit can undo an earlier one.')).toBe('A later edit can undo an earlier one.')
  })

  it('takes the words of the author when a page has them', () => {
    expect(describePage('---\ntitle: A\ndescription: Mine\n---\n# A\n\nText.')).toBe('Mine')
    expect(describePage('---\nlayout: home\nhero:\n  name: Minos\n  tagline: "Follow a session."\n---\n\nText.')).toBe('Follow a session.')
  })
})

describe('the Markdown of a page', () => {
  it('follows the default branch of the repository', () => {
    const text = markdownOf('# A\n\n[Code](../../src/a.ts)\n\n![P](images/p.svg)', 'guides/a.md', { ...site, branch: 'master' })
    expect(text).toContain('https://github.com/AraneaDev/minos/blob/master/src/a.ts')
    expect(text).toContain('https://raw.githubusercontent.com/AraneaDev/minos/master/docs/guides/images/p.svg')
  })

  it('has links that work outside the site', () => {
    const text = markdownOf('# A\n\n[Undone](./undone.md#kinds) [Read me](../README.md) [Out](https://x.dev) [Here](#a)\n\n![P](images/p.svg)', 'guides/a.md', site)
    expect(text).toContain('[Undone](https://minos.aranea.dev/guides/undone.md#kinds)')
    expect(text).toContain('[Read me](https://minos.aranea.dev/README.md)')
    expect(text).toContain('[Out](https://x.dev) [Here](#a)')
    expect(text).toContain('![P](https://raw.githubusercontent.com/AraneaDev/minos/main/docs/guides/images/p.svg)')
  })

  it('links a file outside the pages to the repository, and leaves code alone', () => {
    const text = markdownOf('[Code](../src/a.ts)\n\n```md\n[x](./y.md)\n```', 'a.md', site)
    expect(text).toContain('[Code](https://github.com/AraneaDev/minos/blob/main/src/a.ts)')
    expect(text).toContain('[x](./y.md)')
  })

  it('gives the home page its title and tagline in place of its settings', () => {
    expect(markdownOf('---\nlayout: home\nhero:\n  name: Minos\n  text: "Which prompt?"\n  tagline: "Follow it."\n---\n\n## More', 'index.md', site)).toBe('# Minos\n\nWhich prompt?\n\nFollow it.\n\n## More\n')
  })
})

describe('llms.txt', () => {
  it('names the tool and links the Markdown of every page', () => {
    const text = llms(site, [{ title: 'Get started', items: [{ text: 'Install Minos', page: 'install', description: 'Needs Bun.' }, { text: 'Commands', page: 'commands' }] }])
    expect(text).toBe('# Minos\n\n> See the edits that disappeared from the diff.\n\n## Get started\n\n- [Install Minos](https://minos.aranea.dev/install.md): Needs Bun.\n- [Commands](https://minos.aranea.dev/commands.md)\n')
  })
})

describe('the index', () => {
  it('gives the sections, the pages and what they are about', () => {
    expect(readIndex('# Minos\n\n## Start\n\n- [Install Minos](install.md): needs Bun\n- [Guide](./guides/a.md)\n- [Code](../src/a.md)\n\n## Empty\n')).toEqual([
      { title: 'Start', items: [{ text: 'Install Minos', page: 'install', description: 'needs Bun' }, { text: 'Guide', page: 'guides/a', description: undefined }] },
    ])
    // A description may run on over indented lines, and stops at the next paragraph.
    expect(readIndex('## A\n\n- [B](b.md): what do I\n  need, and where?\n\nText.\n')[0].items[0].description).toBe('what do I need, and where?')
    expect(() => readIndex('- [A](a.md)')).toThrow(/a\.md/u)
  })
})
