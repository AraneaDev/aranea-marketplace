import { describe, expect, it } from 'vitest'

import { cells } from '../../ui-kit/cells'
import { bar, clip, footer, groups, header, panel, tabs, tiles } from '../../ui-kit/parts'
import type { Row, State } from '../../ui-kit/parts'

const text = <P>(row: Row<P>): string => row.map((s) => s.text).join('')
const size = <P>(row: Row<P>): number => cells(text(row))

const head = { mark: '測', name: 'ariadne', context: '64 sessions · 18,240 calls', status: { state: 'look' as State, text: '2 to drop' } }

describe('header', () => {
  it('puts the mark, name and context left and the status right', () => {
    const row = header(head, 60)
    expect(text(row)).toBe(`測  ariadne  64 sessions · 18,240 calls${' '.repeat(10)}▲ 2 to drop`)
    expect(row[0]).toMatchObject({ text: '測', tone: 'accent' })
    expect(row.at(-1)).toMatchObject({ tone: 'look' })
  })

  it('gives up the context first', () => {
    expect(text(header(head, 40))).toMatch(/^測 {2}ariadne {2}64 ses.*… {2}▲ 2 to drop$/u)
    expect(text(header(head, 26))).toBe('測  ariadne    ▲ 2 to drop')
  })

  it('has a sign for every state', () => {
    const signs = (['neutral', 'fine', 'look', 'wrong'] as const).map((state) => text(header({ ...head, status: { state, text: 'x' } }, 60)).at(-3))
    expect(signs).toEqual(['●', '●', '▲', '✕'])
  })
})

describe('tabs', () => {
  it('marks the open one and lets the others be pressed', () => {
    const row = tabs([{ label: 'All sessions', press: 'all' }, { label: 'This session', press: 'one' }], 0, 60)
    expect(text(row)).toBe(' All sessions   This session ')
    expect(row[0]).toMatchObject({ tone: 'accent', fill: 'selected', bold: true })
    expect(row[0]).not.toHaveProperty('press')
    expect(row.find((s) => s.press !== undefined)).toMatchObject({ tone: 'quiet', press: 'one' })
  })

  it('keeps the open one in sight when they do not all fit', () => {
    const items = ['Overview', 'Turns', 'Commands', 'Checks', 'History', 'Settings'].map((label) => ({ label, press: label }))
    for (let active = 0; active < items.length; active++) {
      const row = tabs(items, active, 30)
      expect(text(row)).toContain(items[active]!.label)
      expect(size(row)).toBeLessThanOrEqual(30)
    }
  })
})

describe('tiles', () => {
  const four = [
    { label: 'Every request', figure: '~23.1k', remark: 'tokens', state: 'neutral' as State },
    { label: 'Servers', figure: '6', state: 'neutral' as State },
    { label: 'Unused', figure: '1', state: 'look' as State },
    { label: 'Failing', figure: '0', state: 'fine' as State },
  ]

  it('stands four on a row from 64 columns, two below, and fills the width', () => {
    expect(tiles(four, 64)).toHaveLength(2)
    expect(tiles(four, 63)).toHaveLength(5)
    for (const width of [30, 63, 64, 101]) for (const row of tiles(four, width).filter((r) => r.length > 1)) expect(size(row)).toBe(width)
  })

  it('has an edge in the colour of its state, a capital label and a bold figure', () => {
    const [labels, figures] = tiles(four, 100) as [Row, Row]
    expect(labels.filter((s) => s.text === '▎').map((s) => s.tone)).toEqual(['second', 'second', 'look', 'good'])
    expect(text(labels)).toContain('EVERY REQUEST')
    expect(figures.find((s) => s.text.startsWith('~23.1k'))).toMatchObject({ bold: true, fill: 'panel' })
    expect(text(figures)).toContain('~23.1k tokens')
  })

  it('drops a remark that does not fit whole, never the figure', () => {
    const [, figures] = tiles(four, 30) as [Row, Row]
    expect(text(tiles([{ ...four[0]!, remark: 'tokens in every one' }, four[1]!], 30)[1]!)).not.toContain('tok')
    expect(text(figures)).toContain('~23.1k')
  })
})

describe('panel', () => {
  const rows = [
    { cells: [{ text: 'browser', press: 'browser' }, { text: '  unused', tone: 'quiet' as const }], selected: true },
    { cells: [{ text: 'issues' }] },
  ]

  it('is filled to its full width under a capital title', () => {
    const drawn = panel({ title: 'What can I drop?', note: '2 servers', rows }, 50)
    expect(text(drawn[0]!).trimEnd()).toBe('  WHAT CAN I DROP?  2 servers')
    expect(drawn[0]!.find((s) => s.text.startsWith('WHAT'))).toMatchObject({ tone: 'second', bold: true })
    for (const row of drawn) {
      expect(size(row)).toBe(50)
      expect(row.every((s) => s.fill !== undefined)).toBe(true)
    }
  })

  it('shows the selected row by its edge, its fill and a bold first cell', () => {
    const [, first, second] = panel({ title: 'x', rows }, 50) as [Row<string>, Row<string>, Row<string>]
    expect(first[0]).toMatchObject({ text: '▎', tone: 'accent', fill: 'selected' })
    expect(first.every((s) => s.fill === 'selected')).toBe(true)
    expect(first.find((s) => s.press === 'browser')).toMatchObject({ bold: true })
    expect(first.find((s) => s.text.includes('unused'))).toMatchObject({ tone: 'quietSelected' })
    expect(second[0]).toMatchObject({ text: ' ', fill: 'panel' })
  })

  it('keeps a fill a cell brought itself, such as a diff line', () => {
    const [, row] = panel({ title: 'x', rows: [{ cells: [{ text: '+ a', fill: 'added' }] }] }, 20) as [Row, Row]
    expect(row.find((s) => s.text === '+ a')?.fill).toBe('added')
  })
})

describe('bar', () => {
  it('shows anything above zero, and never more than all', () => {
    expect(text(bar(0, 10, 10, 'fine'))).toBe('─'.repeat(10))
    expect(text(bar(1, 1000, 10, 'fine'))).toBe(`━${'─'.repeat(9)}`)
    expect(text(bar(30, 10, 10, 'fine'))).toBe('━'.repeat(10))
    expect(text(bar(5, 0, 10, 'fine'))).toBe(`━${'─'.repeat(9)}`)
    expect(bar(5, 10, 10, 'look')[0]).toMatchObject({ tone: 'look' })
    expect(bar(5, 10, 10)[0]).toMatchObject({ tone: 'accent' })
  })
})

describe('footer', () => {
  it('names each key, and leaves out what does not fit whole', () => {
    const keys = [{ key: 'tab', does: 'move' }, { key: 'enter', does: 'open' }]
    expect(text(footer(keys, 40))).toBe('tab move  enter open')
    expect(footer(keys, 40)[0]).toMatchObject({ text: 'tab', tone: 'accent' })
    expect(text(footer(keys, 15))).toBe('tab move')
  })

  it('makes one button of a key that does something in this tool', () => {
    const row = footer<string>([{ key: 'tab', does: 'move' }, { key: 'b', does: 'back', press: 'back' }], 40)
    expect(text(row)).toBe('tab move  b back')
    expect(groups(row).map((g) => [g.segments.map((s) => s.text).join(''), g.press, g.hotkey, g.key])).toEqual([
      ['tab', undefined, undefined, undefined],
      [' move', undefined, undefined, undefined],
      ['  ', undefined, undefined, undefined],
      ['b back', 'back', 'b', 'key:b'],
    ])
  })
})

describe('groups', () => {
  it('keeps neighbours with their own address apart, and joins one button in pieces', () => {
    const row: Row<string> = [{ text: 'a', press: 'x', key: '1' }, { text: 'b', press: 'x', key: '1' }, { text: 'c', press: 'x', key: '2' }, { text: 'd' }]
    expect(groups(row).map((g) => g.segments.length)).toEqual([2, 1, 1])
  })
})

describe('every part', () => {
  it('survives a pane of next to nothing', () => {
    for (let width = 0; width < 30; width++) {
      const rows: Row<string>[] = [
        header({ mark: '測', name: 'ariadne', context: 'x', status: { state: 'wrong', text: 'broken' } }, width),
        tabs([{ label: 'Overview', press: 'a' }, { label: 'b', press: 'b' }], 0, width),
        ...tiles([{ label: 'a', figure: '1', state: 'fine' }, { label: 'b', figure: '2', state: 'fine' }], width),
        ...panel<string>({ title: 'x', rows: [{ cells: [{ text: 'y' }] }] }, width),
        ...[bar(1, 2, width - 10)],
      ]
      for (const row of rows) expect(size(row), `${width}: ${text(row)}`).toBeLessThanOrEqual(Math.max(1, width))
    }
  })

  const long = 'サーバー-with-a-really-long-name\nand a line break'
  it('stays within the pane, whatever the width and the text', () => {
    for (let width = 30; width <= 160; width++) {
      const rows: Row<string>[] = [
        header({ mark: '測', name: 'ariadne', context: long, status: { state: 'wrong', text: long } }, width),
        tabs([{ label: long, press: 'a' }, { label: 'b', press: 'b' }], 0, width),
        ...tiles([{ label: long, figure: long, remark: long, state: 'look' }, { label: 'a', figure: '1', state: 'fine' }, { label: 'b', figure: '2', state: 'fine' }], width),
        ...panel({ title: long, note: long, rows: [{ cells: [{ text: long, press: 'x' }, { text: long }], selected: true }] }, width),
        footer([{ key: 'tab', does: long }], width),
        clip([{ text: long }, { text: long }], width),
      ]
      for (const row of rows) {
        expect(size(row), `${width}: ${text(row)}`).toBeLessThanOrEqual(width)
        expect(text(row)).not.toContain('\n')
      }
    }
  })
})
