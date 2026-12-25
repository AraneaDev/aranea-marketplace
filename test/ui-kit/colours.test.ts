import { describe, expect, it } from 'vitest'

import { COLOURS, chooseForPane, chooseForTui, colorDepth } from '../../ui-kit/colours'
import type { Tone } from '../../ui-kit/colours'
import { TOKENS } from '../../ui-kit/tokens'
import source from '../../ui-kit/tokens.json'

/** WCAG contrast between two hex colours. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string): number => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }) as [number, number, number]
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (high + 0.05) / (low + 0.05)
}

describe('the colour table', () => {
  it('is the one in tokens.json, without the colours of brand art', () => {
    const { art, ...tokens } = source
    expect(art).toBeDefined()
    expect(TOKENS).toEqual(tokens)
  })

  it('names the same roles in every set', () => {
    const roles = Object.keys(COLOURS.dark)
    for (const set of Object.values(COLOURS)) expect(Object.keys(set)).toEqual(roles)
  })

  it.each([['dark', ['#000000', '#1e1e1e']], ['light', ['#ffffff']]] as const)('reads well in %s', (name, grounds) => {
    const set = COLOURS[name] as Record<Tone, string>
    const words: Tone[] = ['text', 'accent', 'second', 'good', 'look', 'wrong']
    for (const tone of [...words, 'quiet'] as Tone[]) {
      for (const ground of [...grounds, set.panel]) expect(contrast(set[tone], ground), `${tone} on ${ground}`).toBeGreaterThanOrEqual(4.5)
    }
    for (const tone of [...words, 'quietSelected'] as Tone[]) {
      expect(contrast(set[tone], set.selected), `${tone} on selected`).toBeGreaterThanOrEqual(4.5)
    }
    for (const fill of ['raised', 'sunken'] as Tone[]) {
      for (const tone of [...words, 'quiet'] as Tone[]) expect(contrast(set[tone], set[fill]), `${tone} on ${fill}`).toBeGreaterThanOrEqual(4.5)
    }
    for (const fill of ['added', 'removed'] as Tone[]) {
      for (const tone of ['text', 'good', 'wrong'] as Tone[]) expect(contrast(set[tone], set[fill]), `${tone} on ${fill}`).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('colorDepth', () => {
  it.each([
    [{ COLORTERM: 'truecolor' }, 'full'],
    [{ COLORTERM: '24bit', TERM: 'xterm' }, 'full'],
    [{ WT_SESSION: 'abc', TERM: 'xterm-256color' }, 'full'],
    [{ TERM: 'xterm-256color' }, '256'],
    [{ TERM: 'xterm' }, 'basic'],
    [{ TERM: 'dumb', COLORTERM: 'truecolor' }, 'basic'],
    [{}, 'basic'],
  ] as const)('%o shows %s', (env, depth) => {
    expect(colorDepth(env)).toBe(depth)
  })
})

describe('chooseForPane', () => {
  const terminal = { surface: 'terminal', depth: 'full' } as const

  it('uses the brand colours in exactly dark and exactly light', () => {
    expect(chooseForPane({ ...terminal, theme: 'dark' })).toBe('dark')
    expect(chooseForPane({ ...terminal, theme: 'light' })).toBe('light')
  })

  it.each(['auto', 'dark-daltonized', 'light-daltonized', 'dark-ansi', 'light-ansi', 'my-theme', '', undefined, null, 1])(
    'leaves theme %o to Claude', (theme) => {
      expect(chooseForPane({ ...terminal, theme })).toBe('claude')
    })

  it('leaves a terminal without true colour, and every other surface, to Claude', () => {
    expect(chooseForPane({ theme: 'dark', surface: 'terminal', depth: '256' })).toBe('claude')
    expect(chooseForPane({ theme: 'dark', surface: 'terminal', depth: 'basic' })).toBe('claude')
    expect(chooseForPane({ theme: 'dark', surface: 'desktop', depth: 'full' })).toBe('claude')
  })
})

describe('chooseForTui', () => {
  it('is dark unless the app says light', () => {
    expect(chooseForTui({ depth: 'full' })).toBe('dark')
    expect(chooseForTui({ depth: 'full', mode: 'light' })).toBe('light')
    expect(chooseForTui({ depth: '256' })).toBe('dark256')
    expect(chooseForTui({ depth: 'basic' })).toBe('basic')
    expect(chooseForTui({ depth: '256', mode: 'light' })).toBe('basic')
  })
})
