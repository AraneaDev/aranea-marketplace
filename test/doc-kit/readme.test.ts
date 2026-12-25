import { describe, expect, it } from 'vitest'

import { END, TOP, bottom, place, top } from '../../doc-kit/readme.js'
import type { Brand } from '../../src/schema.js'

const minos: Brand & { repository: string } = {
  name: 'Minos', promise: 'See the edits that disappeared from the diff.', mark: 'docs/media/mark.svg', repository: 'AraneaDev/minos',
  docs: 'https://minos.aranea.dev', page: 'https://aranea.dev/tools/minos', platforms: 'Linux | macOS',
}

describe('the top of a README', () => {
  it('is the banner as the title, the links and at most five badges', () => {
    const made = top({ ...minos, observatory: true })
    expect(made).toContain('<h1><picture>')
    expect(made).toContain('srcset="docs/media/banner-light.svg"')
    expect(made).toContain('src="docs/media/banner.svg" alt="Minos: See the edits that disappeared from the diff."')
    expect(made).toContain('[Install](#install) · [Documentation](https://minos.aranea.dev) · [Tool page](https://aranea.dev/tools/minos)')
    expect(made.match(/^\[!\[/gmu)).toHaveLength(5)
  })

  it('takes the banner from its own folder when the mark lives in the app', () => {
    const made = top({ ...minos, mark: 'web/public/icon.svg', banner: 'docs/images' })
    expect(made).toContain('src="docs/images/banner.svg"')
    expect(made).toContain('srcset="docs/images/banner-light.svg"')
  })

  it('leaves out what a tool does not have, and uses full addresses for one that is on npm', () => {
    const made = top({ ...minos, docs: undefined, platforms: undefined, npm: true })
    expect(made).not.toContain('Documentation')
    expect(made.match(/^\[!\[/gmu)).toHaveLength(3)
    expect(made).toContain('src="https://raw.githubusercontent.com/AraneaDev/minos/main/docs/media/banner.svg"')
  })

  it('follows the default branch of the repository', () => {
    const made = top({ ...minos, branch: 'master', npm: true })
    expect(made).toContain('ci.yml?branch=master&label=CI')
    expect(made).toContain('AraneaDev/minos/master/docs/media/banner.svg')
    expect(made).not.toContain('main')
  })
})

describe('the bottom of a README', () => {
  it('links only the files that are there', () => {
    expect(bottom(minos, ['LICENSE'])).toContain('[Documentation](https://minos.aranea.dev) · [License](LICENSE)')
    expect(bottom(minos, ['LICENSE', 'CONTRIBUTING.md', 'CHANGELOG.md'])).toContain('[Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [License](LICENSE)')
  })
})

describe('placing the parts', () => {
  const readme = `${TOP.join('\nold\n')}\n\nMy own text, with <b>marks</b>.\n\n## Install\n\n${END.join('\n')}\n`

  it('changes only what is between the markers, and nothing the second time', () => {
    const once = place(readme, 'new top', 'new end')
    expect(once).toBe(`${TOP[0]}\nnew top\n${TOP[1]}\n\nMy own text, with <b>marks</b>.\n\n## Install\n\n${END[0]}\nnew end\n${END[1]}\n`)
    expect(place(once, 'new top', 'new end')).toBe(once)
  })

  it('says which markers to add when they are missing or double', () => {
    expect(() => place('# Minos', 'a', 'b')).toThrow(/aranea-top/u)
    expect(() => place(readme + readme, 'a', 'b')).toThrow(/once/u)
  })
})
