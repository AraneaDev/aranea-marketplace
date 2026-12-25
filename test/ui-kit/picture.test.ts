import { describe, expect, it } from 'vitest'

import { COLOURS } from '../../ui-kit/colours'
import { picture } from '../../ui-kit/tools/picture'

const CELL = 10
const texts = (svg: string) => [...svg.matchAll(/<text x="([\d.]+)"[^>]*textLength="([\d.]+)"[^>]*>([^<]*)<\/text>/gu)].map(([, x, size, text]) => ({ x: Number(x), size: Number(size), text }))

describe('a picture of the kit', () => {
  it('puts text on the terminal grid, a mark on two cells', () => {
    const [mark, name] = texts(picture([[{ text: '眼' }, { text: 'ab' }]], 'dark', 'A header'))
    expect(mark).toMatchObject({ size: 2 * CELL, text: '眼' })
    expect(name).toMatchObject({ x: mark!.x + 2 * CELL, size: 2 * CELL, text: 'ab' })
  })

  it('takes the colours of the set it is asked for', () => {
    const row = [{ text: 'x', tone: 'accent' as const, fill: 'panel' as const, bold: true }]
    for (const set of ['dark', 'light'] as const) {
      const svg = picture([row], set, 'A cell')
      expect(svg).toContain(`fill="${COLOURS[set].accent}"`)
      expect(svg).toContain(`fill="${COLOURS[set].panel}"`)
      expect(svg).toContain('font-weight="700"')
    }
  })

  it('draws edges and bars as shapes, so no font leaves gaps in them', () => {
    const svg = picture([[{ text: '▎', tone: 'accent' }, { text: '━━', tone: 'good' }, { text: '──', tone: 'line' }]], 'dark', 'A bar')
    expect(texts(svg)).toEqual([])
    expect(svg.match(/<rect/gu)).toHaveLength(4)
  })

  it('escapes what is markup and says what it shows', () => {
    const svg = picture([[{ text: 'a<b&c' }]], 'dark', 'Less & more')
    expect(svg).toContain('a&lt;b&amp;c')
    expect(svg).toContain('<title>Less &amp; more</title>')
  })
})
