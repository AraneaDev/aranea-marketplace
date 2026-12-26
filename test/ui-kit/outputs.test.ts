import { readFileSync } from 'node:fs'
import { stripVTControlCharacters } from 'node:util'
import { describe, expect, it } from 'vitest'

import { ansi } from '../../ui-kit/ansi'
import type { ColourSet } from '../../ui-kit/colours'
import { paint } from '../../ui-kit/paint'
import { bar, footer, header, panel, tabs, tiles } from '../../ui-kit/parts'
import type { Row } from '../../ui-kit/parts'
import { rust } from '../../ui-kit/tools/rust'
import tokens from '../../ui-kit/tokens.json'

const SETS: ColourSet[] = ['dark', 'light', 'dark256', 'basic']

const sample = (width: number): Row<string>[] => [
  header({ mark: '測', name: 'ariadne', context: '64 sessions', status: { state: 'look', text: '2 to drop' } }, width),
  tabs([{ label: 'All sessions', press: 'all' }, { label: 'This session', press: 'one' }], 0, width),
  ...tiles([{ label: 'Servers', figure: '6', state: 'neutral' }, { label: 'Failing', figure: '1', state: 'wrong' }], width),
  ...panel({ title: 'Servers', rows: [{ cells: [{ text: 'issues ', press: 'issues' }, ...bar(3, 5, 10)], selected: true }] }, width),
  footer([{ key: 'tab', does: 'move' }], width),
]

describe('paint', () => {
  it('gives an element its colours, and nothing where the terminal decides', () => {
    expect(paint({ text: 'x', tone: 'accent', fill: 'panel', bold: true }, 'dark')).toEqual({ color: '#3bff9e', backgroundColor: '#191d26', bold: true })
    expect(paint({ text: 'x', tone: 'accent' }, 'claude')).toEqual({ color: 'suggestion' })
    expect(paint({ text: 'x', tone: 'text', fill: 'panel' }, 'basic')).toEqual({})
    expect(paint({ text: 'x', tone: 'accent' }, 'basic')).toEqual({ color: 'greenBright' })
    expect(paint({ text: 'x' }, 'dark')).toEqual({ color: '#edf3f6' })
    expect(paint({ text: '  ' }, 'dark')).toEqual({})
  })

  it('gives text on a fill of ours a colour of ours', () => {
    expect(paint({ text: 'x', fill: 'panel' }, 'light')).toEqual({ color: '#08090b', backgroundColor: '#f1f4f6' })
  })
})

describe('ansi', () => {
  it('writes the codes of the set', () => {
    expect(ansi([{ text: 'x', tone: 'accent', fill: 'panel', bold: true }], 'dark')).toBe('\u001b[1;38;2;59;255;158;48;2;25;29;38mx\u001b[0m')
    expect(ansi([{ text: 'x', tone: 'accent', fill: 'panel' }], 'dark256')).toMatch(/^\u001b\[38;5;\d+;48;5;234mx\u001b\[0m$/u)
    expect(ansi([{ text: 'x', tone: 'accent' }], 'basic')).toBe('\u001b[92mx\u001b[0m')
    expect(ansi([{ text: ' ' }], 'dark')).toBe(' ')
  })

  it('stripes a row in grey where there are 256 colours, not in the blue nearest to the dark fill', () => {
    expect(ansi([{ text: 'x', fill: 'stripe' }], 'dark256')).toMatch(/;48;5;234mx/u)
  })

  it.each([['added', 'good'], ['removed', 'wrong']] as const)('marks an %s line by its text on a grey ground where there are 256 colours', (fill, tone) => {
    expect(ansi([{ text: 'x', fill }], 'dark256')).toBe(ansi([{ text: 'x', fill: 'raised', tone }], 'dark256'))
    expect(ansi([{ text: 'x', fill }], 'dark')).toBe(ansi([{ text: 'x', fill, tone: 'text' }], 'dark'))
    expect(ansi([{ text: 'x', fill, tone: 'quiet' }], 'dark256')).toBe(ansi([{ text: 'x', fill: 'raised', tone: 'quiet' }], 'dark256'))
  })

  it('has only grey grounds where there are 256 colours: the palette has no dark tints', () => {
    for (const fill of ['panel', 'selected', 'raised', 'sunken', 'stripe', 'added', 'removed'] as const) {
      const number = Number(/;48;5;(\d+)m/u.exec(ansi([{ text: 'x', fill }], 'dark256'))?.[1])
      expect(number, fill).toBeGreaterThanOrEqual(232)
      expect(number, fill).toBeLessThanOrEqual(237)
      const inRust = Number(new RegExp(`DARK256[^}]* ${fill}: Color::Indexed\\((\\d+)\\)`, 'u').exec(rust(tokens))?.[1])
      expect(inRust, `${fill} in Rust`).toBeGreaterThanOrEqual(232)
      expect(inRust, `${fill} in Rust`).toBeLessThanOrEqual(237)
    }
  })

  it('is plain without colour, and never passes on what the text brought', () => {
    expect(ansi([{ text: 'x', tone: 'accent', bold: true }], 'dark', { noColor: true })).toBe('x')
    expect(ansi([{ text: 'a\u001b[2Jb' }], 'dark')).toBe('\u001b[38;2;237;243;246ma[2Jb\u001b[0m')
  })
})

describe('one screen', () => {
  it.each([40, 80, 120])('has the same text in every output at %i columns', (width) => {
    for (const row of sample(width)) {
      const plain = row.map((s) => s.text).join('')
      for (const set of SETS) expect(stripVTControlCharacters(ansi(row, set as 'dark'))).toBe(plain)
    }
  })
})

describe('the Rust colours', () => {
  const file = readFileSync(new URL('../../ui-kit/generated/colours.rs', import.meta.url), 'utf8')

  it('are the ones in tokens.json', () => {
    expect(file).toBe(rust(tokens))
  })

  it('name every role as a ratatui colour, and the marks', () => {
    expect(file).toContain('pub const DARK: Colours = Colours {')
    expect(file).toContain('accent: Color::Rgb(59, 255, 158),')
    expect(file).toContain('quiet_selected: Color::Rgb(163, 184, 176),')
    expect(file).toContain('accent: Color::LightGreen,')
    expect(file).toContain('panel: Color::Reset,')
    expect(file).toContain('pub const NEKYIA: &str = "憶";')
    expect(file).not.toContain('suggestion')
  })
})

describe('the Rust colours for a terminal with 256', () => {
  const set = /DARK256: Colours = Colours \{([^}]*)\}/u.exec(rust(tokens))?.[1] ?? ''

  it('are numbers of that palette, which such a terminal can show', () => {
    const values = set.trim().split('\n')
    expect(values).toHaveLength(Object.keys(tokens.colours.dark).length)
    for (const value of values) expect(value).toMatch(/: Color::Indexed\(\d{2,3}\),$/u)
  })

  it('keep the fills apart from each other', () => {
    const fills = ['panel', 'stripe', 'raised', 'sunken', 'selected'].map((role) => new RegExp(` ${role}: (.*),`, 'u').exec(set)?.[1])
    expect(new Set(fills).size).toBe(fills.length)
  })

  it('miss no role', () => {
    const more = { ...tokens, colours: { dark: { ...tokens.colours.dark, glow: '#ffffff' }, dark256: { ...tokens.colours.dark256, glow: '#ffffff' } } }
    expect(() => rust(more)).toThrow('glow')
  })
})
