import { COLOURS } from '../colours'
import type { Tone } from '../colours'
import { MARKS, bar, columns, footer, header, indent, panel, roomIn, sizeOf, stand, table, tabs, tiles } from '../parts'
import type { PanelRow, Row, State } from '../parts'
import { picture } from './picture'

/** The pictures of the manual in `ui-kit/docs`, drawn by the parts they show. Everything in them is made up. */

const WIDTH = 84
const roomy = { roomy: true }

const HEAD = header({ mark: MARKS.nekyia, name: 'sample', context: 'a made-up project', status: { state: 'look', text: '1 needs a look' } }, WIDTH)
const TABS = tabs([{ label: 'Overview', press: 'a' }, { label: 'History', press: 'b' }, { label: 'Settings', press: 'c' }], 0, WIDTH) as Row
const TILES = [
  { label: 'Checked', figure: '22', remark: 'files', state: 'neutral' },
  { label: 'Fine', figure: '18', remark: 'as expected', state: 'fine' },
  { label: 'To look at', figure: '3', remark: 'since today', state: 'look' },
  { label: 'Wrong', figure: '1', remark: 'needs a fix', state: 'wrong' },
] as const
const KEYS = footer([{ key: '↑↓', does: 'move' }, { key: 'enter', does: 'open' }, { key: 'q', does: 'quit' }], WIDTH)

const FILES: readonly [string, number, State][] = [['orders.ts', 92, 'fine'], ['invoice.ts', 81, 'fine'], ['report.ts', 46, 'look'], ['legacy.ts', 12, 'wrong']]

function files(): Row[] {
  const room = roomIn(WIDTH, roomy)
  const right = columns([{ name: 'Share', width: 8 }, { name: 'Lines', width: 8 }], room)
  const rows = FILES.map(([name, share, state], i): PanelRow => {
    const left: Row = [{ text: name.padEnd(16) }, ...bar(share, 100, 30, state)]
    return { selected: i === 0, cells: [...left, { text: ' '.repeat(room - sizeOf(left) - right.width) }, ...right.cells([{ text: `${share}%` }, { text: String(share * 4) }])] }
  })
  return table({ title: 'Files', note: '4 of 22', heads: right.heads, rows }, WIDTH, roomy)
}

const PANEL = panel({ title: 'What changed', rows: [
  { cells: [{ text: 'report.ts  ' }, { text: 'two tests are missing', tone: 'quiet' }] },
  { cells: [{ text: '+ a line that came in', fill: 'added' }] },
  { cells: [{ text: '- a line that went out', fill: 'removed' }] },
] }, WIDTH, roomy)

const SCREEN = stand({ head: [HEAD, [], TABS, []], body: [...tiles(TILES, WIDTH, roomy), [], ...files()], foot: [KEYS] }, 24)
const screen: Row[] = [...SCREEN.head, ...SCREEN.body, ...SCREEN.foot]

const ROLES: Readonly<Record<string, string>> = {
  text: 'text', quiet: 'text that may be missed', quietSelected: 'the same, on the selected row', accent: 'the open tab, keys, the selected edge', second: 'titles and names of columns',
  good: 'fine', look: 'needs a look', wrong: 'wrong', panel: 'the ground of tiles and panels', selected: 'the selected row, the open tab', raised: 'a layer above a panel',
  sunken: 'a field or code inside a panel', stripe: 'every other row of a table', line: 'edges and what is left of a bar', added: 'a line that came in', removed: 'a line that went out',
  addedText: 'the text of a line that came in', removedText: 'the text of a line that went out',
}

/** Every role with its colour, as text or as the ground it is meant for. */
function roles(set: 'dark' | 'light'): Row[] {
  const isGround = (role: string): boolean => ['panel', 'selected', 'raised', 'sunken', 'stripe', 'added', 'removed'].includes(role)
  return (Object.keys(COLOURS[set]) as Tone[]).map((role): Row => [
    isGround(role) ? { text: '  Aa  ', fill: role } : { text: role === 'line' ? '──────' : '  Aa  ', tone: role, bold: true },
    { text: `  ${role.padEnd(16)}` },
    { text: (COLOURS[set][role] ?? '').padEnd(11), tone: 'quiet' },
    { text: (ROLES[role] ?? '').padEnd(40), tone: 'quiet' },
  ])
}

/** The file name of every picture and what is in it. */
export const pictures = (): Record<string, string> => ({
  'screen-dark.svg': picture(screen, 'dark', 'A sample screen in the dark colours: header, tabs, four tiles, a table and the keys on the last row'),
  'screen-light.svg': picture(screen, 'light', 'The same sample screen in the light colours'),
  'colours-dark.svg': picture(roles('dark'), 'dark', 'Every role with its dark colour and what it is for'),
  'colours-light.svg': picture(roles('light'), 'light', 'Every role with its light colour and what it is for'),
  'header.svg': picture([HEAD], 'dark', 'A header: mark, name, context and the state at the right'),
  'tabs.svg': picture([TABS], 'dark', 'Three tabs, the open one as a green chip'),
  'tiles.svg': picture(tiles(TILES, WIDTH, roomy), 'dark', 'Four roomy tiles, one in each state'),
  'tiles-tight.svg': picture(tiles(TILES, WIDTH), 'dark', 'The same four tiles in the tight form'),
  'panel.svg': picture(PANEL, 'dark', 'A panel with a title, a line of text, an added line and a removed line'),
  'table.svg': picture(files(), 'dark', 'A table with striped rows, bars and two columns at the right'),
  'footer.svg': picture(indent([KEYS], 0), 'dark', 'A footer with three keys and what they do'),
})
