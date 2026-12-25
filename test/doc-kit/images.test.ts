import { describe, expect, it } from 'vitest'

import { banner, card, hero, lost } from '../../doc-kit/brand-art.js'
import { checkImage } from '../../doc-kit/check-image.js'
import { readMark } from '../../doc-kit/mark.js'

const MINOS = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><title>Minos · 記</title><rect width="64" height="64" rx="8" fill="#08090b"/>
<path d="M10 8H24M4 17H30M10 41H25V55H10Z" fill="none" stroke="#3bff9e" stroke-width="4" stroke-linejoin="miter"/><circle cx="56" cy="8" r="3" fill="#957aff"/></svg>`
const minos = { name: 'Minos', promise: 'See the edits that disappeared from the diff.', mark: readMark(MINOS) }

describe('a mark', () => {
  it('is split into the strokes it is written with, and keeps its accent', () => {
    expect(minos.mark.strokes.map((s) => s.d)).toEqual(['M10 8H24', 'M4 17H30', 'M10 41H25V55H10Z'])
    expect(minos.mark.strokes[0]).toMatchObject({ width: 4 })
    expect(minos.mark.accents).toHaveLength(1)
  })

  it('takes its strokes from a group too, and refuses a path it cannot split', () => {
    const grouped = readMark('<svg viewBox="0 0 64 64"><g fill="none" stroke="#3bff9e" stroke-width="5.8"><path d="M12 22H24"/><path d="M18 22V42" /></g><path fill="#7a5cff" d="M38 3H44V9H38Z"/></svg>')
    expect(grouped.strokes).toEqual([{ d: 'M12 22H24', width: 5.8 }, { d: 'M18 22V42', width: 5.8 }])
    expect(grouped.accents).toHaveLength(1)
    expect(() => readMark('<svg viewBox="0 0 64 64"><path stroke="#3bff9e" stroke-width="4" d="M1 1h4m3 3h4"/></svg>')).toThrow(/absolute/u)
  })

  it('takes a filled shape, such as the spider, as one piece', () => {
    const spider = readMark('<svg viewBox="0 0 32 32"><svg x="2" y="2" width="28" height="28" viewBox="40 84 240 240"><path fill="#3bff9e" d="M129 99L106 117Z"/></svg></svg>')
    expect(spider.strokes).toEqual([])
    expect(spider.shape).toEqual({ d: 'M129 99L106 117Z', box: [40, 84, 240, 240] })
  })
})

describe('the banner', () => {
  it('keeps the rules for images, dark and light', () => {
    for (const mode of ['dark', 'light'] as const) expect(checkImage(banner(minos, mode), 'banner')).toEqual([])
  })

  it('writes every stroke and says what it shows', () => {
    const svg = banner(minos, 'dark')
    for (const { d } of minos.mark.strokes) expect(svg).toContain(`d="${d}"`)
    expect(svg).toContain('<title>Minos: See the edits that disappeared from the diff.</title>')
  })

  it('has opened within three seconds', () => {
    const many = { ...minos, mark: { ...minos.mark, strokes: Array.from({ length: 24 }, (_, i) => ({ d: `M${i} 0V9`, width: 4 })) } }
    const delays = [...banner(many, 'dark').matchAll(/animation-delay:([\d.]+)s/gu)].map((m) => Number(m[1]))
    expect(Math.max(...delays)).toBeLessThanOrEqual(2.3)
  })

  it('makes a long name smaller, gives a long promise two lines, and stops at a promise that cannot be read on a phone', () => {
    const long = banner({ ...minos, name: 'Aranea marketplace' }, 'dark')
    expect(checkImage(long, 'banner')).toEqual([])
    expect(checkImage(banner({ ...minos, promise: 'Find the tests that keep passing when the code they cover is broken.' }, 'dark'), 'banner')).toEqual([])
    expect(() => banner({ ...minos, promise: 'word '.repeat(30) }, 'dark')).toThrow(/too long/u)
  })
})

describe('the other brand art', () => {
  it('keeps the rules as well', () => {
    for (const mode of ['dark', 'light'] as const) {
      expect(checkImage(hero(minos, mode), 'hero')).toEqual([])
      expect(checkImage(lost(mode), 'lost')).toEqual([])
    }
    expect(checkImage(card({ ...minos, address: 'aranea.dev/tools/minos' }), 'card')).toEqual([])
  })
})

describe('the rules for images', () => {
  const svg = (body: string, head = '<title>Fine</title>') => `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="360" viewBox="0 0 1280 360">${head}${body}</svg>`
  it.each([
    ['no title', svg('', ''), /title/u],
    ['a script', svg('<script>1</script>'), /script/u],
    ['an event handler', svg('<g onload="x()"/>'), /script/u],
    ['something from outside', svg('<image href="https://example.com/a.png"/>'), /outside/u],
    ['a colour that is not in the kit', svg('<path fill="#123456"/>'), /#123456/u],
    ['movement that cannot be turned off', svg('<style>.a{animation:x 1s}</style>'), /reduced-motion/u],
    ['the wrong size', svg('').replaceAll('360', '361'), /1280x360/u],
    ['too much weight', svg(`<desc>${'x'.repeat(61_000)}</desc>`), /60 KB/u],
  ])('notice %s', (_, image, problem) => { expect(checkImage(image, 'banner').join('\n')).toMatch(problem) })

  it('let nothing move in a screen', () => {
    const moving = '<svg xmlns="http://www.w3.org/2000/svg" width="880" height="100" viewBox="0 0 880 100"><title>A</title><style>.a{animation:x 1s}@media (prefers-reduced-motion:reduce){.a{animation:none}}</style></svg>'
    expect(checkImage(moving, 'screen').join('\n')).toMatch(/move/u)
  })
})
