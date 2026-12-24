import { ansi } from '../ansi'
import { chooseForTui, colorDepth } from '../colours'
import type { ColourSet } from '../colours'
import { MARKS, bar, footer, header, panel, tabs, tiles } from '../parts'
import type { Row } from '../parts'

/** Prints a made-up screen, to see the kit in a plain terminal: `npm run sample:ui-kit [-- dark|light|dark256|basic]`. */
const SETS = ['dark', 'light', 'dark256', 'basic'] as const satisfies readonly ColourSet[]
const asked = SETS.find((set) => set === process.argv[2])
const set = asked ?? chooseForTui({ depth: colorDepth(process.env) })
const width = Math.min(process.stdout.columns ?? 80, 100)

const rows: Row<string>[] = [
  header({ mark: MARKS.nekyia, name: 'sample', context: `the ${set} colours`, status: { state: 'look', text: '1 needs a look' } }, width),
  [],
  tabs([{ label: 'Overview', press: 'a' }, { label: 'History', press: 'b' }, { label: 'Settings', press: 'c' }], 0, width),
  [],
  ...tiles([
    { label: 'Neutral', figure: '22', remark: 'things', state: 'neutral' },
    { label: 'Fine', figure: '14', state: 'fine' },
    { label: 'Look', figure: '3', state: 'look' },
    { label: 'Wrong', figure: '1', state: 'wrong' },
  ], width),
  [],
  ...panel({ title: 'A list', note: '3 rows', rows: [
    { selected: true, cells: [{ text: 'the selected row   ', press: 'x' }, ...bar(9, 10, 20), { text: '  90%', tone: 'quiet' }] },
    { cells: [{ text: 'a row to look at   ' }, ...bar(4, 10, 20, 'look'), { text: '  40%', tone: 'quiet' }] },
    { cells: [{ text: '+ a line that came in', fill: 'added' }] },
  ] }, width),
  [],
  footer([{ key: '↑↓', does: 'move' }, { key: 'enter', does: 'open' }, { key: 'q', does: 'quit' }], width),
]
console.log(`\n${rows.map((row) => ansi(row, set, { noColor: process.env.NO_COLOR !== undefined })).join('\n')}\n`)
