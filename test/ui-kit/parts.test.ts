import { describe, expect, it } from 'vitest'

import { cells } from '../../ui-kit/cells'
import { bar, clip, columns, footer, groups, header, indent, isRoomy, panel, roomIn, stand, table, tabs, tiles } from '../../ui-kit/parts'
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
    // Claude Code swaps the two colours of a focused button, which makes a mint chip of this and a white block of anything else.
    expect(first.find((s) => s.press === 'browser')).toMatchObject({ bold: true, tone: 'accent' })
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
    expect(text(footer(keys, 40))).toBe('tab move   enter open')
    expect(footer(keys, 40)[0]).toMatchObject({ text: 'tab ', tone: 'accent' })
    expect(text(footer(keys, 15))).toBe('tab move')
  })

  it('writes a shortcut as Claude Code does, and leaves that part of the button to it', () => {
    const keys = [{ key: 'b', does: 'back', press: 'back' }, { key: 'tab', does: 'move' }]
    const row = footer(keys, 40)
    // One way of writing within a row, and as wide as what ends up on the screen.
    expect(text(row)).toBe('b: back   tab: move')
    expect(groups(row).map((g) => [g.segments.map((s) => s.text).join(''), g.hotkey])).toEqual([['back', 'b'], ['   ', undefined], ['tab: ', undefined], ['move', undefined]])
  })

  it('puts the accent on the button the keyboard is on', () => {
    const keys = [{ key: 'b', does: 'back', press: 'back' }, { key: 'n', does: 'next', press: 'next' }]
    expect(footer(keys, 40, 'key:n').filter((s) => s.press !== undefined).map((s) => s.tone)).toEqual(['accent', 'quiet', 'accent', 'accent'])
  })

  it('makes one button of a key that does something in this tool', () => {
    const row = footer<string>([{ key: 'tab', does: 'move' }, { key: 'b', does: 'back', press: 'back' }], 40)
    expect(text(row)).toBe('tab: move   b: back')
    expect(groups(row).map((g) => [g.segments.map((s) => s.text).join(''), g.press, g.hotkey, g.key])).toEqual([
      ['tab: ', undefined, undefined, undefined],
      ['move', undefined, undefined, undefined],
      ['   ', undefined, undefined, undefined],
      ['back', 'back', 'b', 'key:b'],
    ])
  })
})

describe('a roomy pane', () => {
  const roomy = true
  const blank = (row: Row<string>): boolean => text(row).replaceAll('▎', '').trim() === ''

  it('is one with height and width to spare', () => {
    expect(isRoomy(115, 92)).toBe(true)
    expect(isRoomy(59, 92)).toBe(false)
    expect(isRoomy(115, 31)).toBe(false)
  })

  it('has tiles with air above and below, the remark on its own line and two cells between', () => {
    const drawn = tiles([
      { label: 'Servers', figure: '12', remark: 'configured', state: 'neutral' },
      { label: 'Failing', figure: '0', state: 'fine' },
    ], 80, { roomy })
    expect(drawn.map((row) => blank(row))).toEqual([true, false, true, false, false, true])
    expect(text(drawn[1]!)).toMatch(/^▎  SERVERS/)
    expect(text(drawn[3]!)).toMatch(/^▎  12 /)
    expect(text(drawn[4]!)).toMatch(/^▎  configured/)
    for (const row of drawn) {
      expect(size(row)).toBe(80)
      expect(row.filter((s) => s.fill === undefined).map((s) => s.text)).toEqual(['  '])
    }
  })

  it('has panels with air round the title and the rows', () => {
    const drawn = panel<string>({ title: 'What', rows: [{ cells: [{ text: 'a' }] }, { cells: [{ text: 'b' }], selected: true }] }, 40, { roomy })
    expect(drawn.map((row) => blank(row))).toEqual([true, false, true, false, false, true])
    expect(text(drawn[1]!)).toMatch(/^ {3}WHAT/)
    expect(text(drawn[4]!)).toMatch(/^▎ {2}b/)
    expect(roomIn(40, { roomy })).toBe(34)
    for (const row of drawn) expect(size(row)).toBe(40)
  })
})

describe('table', () => {
  const rows = ['a', 'b', 'c'].map((name) => ({ cells: [{ text: name }] }))
  const heads: Row = [{ text: '  TOOLS  CALLS' }]

  it('names its columns at the right, and stripes every other row on the bare ground', () => {
    const drawn = table({ title: 'Deferred', note: 'names only', heads, rows }, 60)
    expect(text(drawn[0]!)).toMatch(/^ {2}DEFERRED {2}names only {20,}TOOLS {2}CALLS $/)
    expect(drawn[0]!.filter((s) => s.text.includes('CALLS')).map((s) => s.tone)).toEqual(['second'])
    expect(drawn.slice(1).map((row) => row[0]!.fill)).toEqual([undefined, 'stripe', undefined])
    for (const row of drawn) expect(size(row)).toBe(60)
    expect(table({ title: 'Deferred', heads, rows }, 60, { roomy: true })).toHaveLength(5)
  })

  it('gives up the note first and the column names next, never the title', () => {
    expect(text(table({ title: 'Deferred', note: 'names only', heads, rows }, 32)[0]!)).not.toContain('names')
    const [narrow] = table({ title: 'Sent with it all', heads, rows }, 24)
    expect(text(narrow!)).toContain('SENT WITH IT ALL')
    expect(text(narrow!)).not.toContain('CALLS')
  })
})

describe('columns', () => {
  const defs = [{ name: 'By', width: 10 }, { name: 'Changes', width: 9 }]

  it('lines names and values up at the right', () => {
    const at = columns(defs, 40)
    expect(text(at.heads)).toBe('        BY  CHANGES')
    expect(text(at.cells([{ text: 'auto', tone: 'look' }, { text: '12' }]))).toBe('      auto       12')
    expect(at.cells([{ text: 'auto', tone: 'look' }, { text: '12' }]).map((s) => s.tone)).toEqual(['look', 'quiet'])
    expect(at.width).toBe(19)
  })

  it('gives up the last ones first', () => {
    expect(text(columns(defs, 18).heads).trim()).toBe('BY')
    expect(columns(defs, 5)).toMatchObject({ width: 0, heads: [] })
  })
})

describe('stand', () => {
  const line = (t: string): Row => [{ text: t }]
  const screen = { head: [line('head')], body: [line('a'), line('b')], foot: [line('keys')] }
  const all = (s: { head: Row[]; body: Row[]; foot: Row[] }): string[] => [...s.head, ...s.body, ...s.foot].map((r) => text(r))

  it('puts the keys on the last row', () => {
    const { isTall, ...at } = stand(screen, 10)
    expect(isTall).toBe(false)
    expect(all(at)).toHaveLength(10)
    expect(all(at).at(-1)).toBe('keys')
  })

  it('says so when the middle has to scroll, and leaves it alone', () => {
    expect(stand(screen, 4)).toMatchObject({ isTall: false, body: screen.body })
    expect(stand(screen, 3)).toMatchObject({ isTall: true, body: screen.body })
    expect(stand(screen, null)).toMatchObject({ isTall: false, body: screen.body })
  })

  it('counts what is higher than one line, such as a diff', () => {
    const block = { lines: 5 }
    const tall = { head: [], body: [line('a'), block], foot: [line('keys')] }
    const rows = (r: Row | typeof block): number => ('lines' in r ? r.lines : 1)
    expect(stand(tall, 7, rows)).toMatchObject({ isTall: false, body: tall.body })
    expect(stand(tall, 6, rows).isTall).toBe(true)
    expect(stand(tall, 9, rows).body).toHaveLength(4)
  })

  it('keeps a margin that is not pressed or filled', () => {
    const [row] = indent([[{ text: 'x', fill: 'panel' }]], 2)
    expect(row![0]).toEqual({ text: '  ' })
    expect(text(row!)).toBe('  x')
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
