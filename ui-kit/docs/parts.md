# Parts

A part takes data and a width in terminal cells, and returns rows. A row is a list of segments: a text with a role for its colour, and optionally a ground, bold type or something to press.

```ts
import { MARKS, footer, header, panel, tiles } from './kit/parts'
```

## Roomy or tight

`tiles`, `panel`, `table` and `roomIn` take `{ roomy: true }`. Roomy is the look I aim for: air around every title, and two cells between tiles. The tight form is for a low or narrow pane. Ask `isRoomy(columns, rows)` which one fits.

## Header

![A header with a mark, a name, the context and the state at the right](./images/header.svg)

```ts
header({
  mark: MARKS.nekyia,
  name: 'sample',
  context: 'a made-up project',
  status: { state: 'look', text: '1 needs a look' },
}, width)
```

The state stays when there is little room. The context gives way first.

## Tabs

![Three tabs, the open one as a green chip](./images/tabs.svg)

```ts
tabs([{ label: 'Overview', press: 'a' }, { label: 'History', press: 'b' }], 0, width)
```

`press` is whatever you want back when the tab is pressed. When the tabs don't all fit, those around the open one stay.

## Tiles

![Four roomy tiles, one in each state](./images/tiles.svg)

```ts
tiles([{ label: 'Fine', figure: '18', remark: 'as expected', state: 'fine' }], width, { roomy: true })
```

From 64 cells four tiles stand on a row, below that two. The tight form:

![The same four tiles in the tight form](./images/tiles-tight.svg)

## Panel

Use a panel for text and short lists.

![A panel with a title, a line of text, an added line and a removed line](./images/panel.svg)

```ts
panel({
  title: 'What changed',
  rows: [
    { cells: [{ text: 'report.ts' }] },
    { cells: [{ text: '+ a line that came in', fill: 'added' }] },
  ],
}, width, { roomy: true })
```

Set `selected: true` on a row to mark it. Its first text turns bold, so it also shows without colour.

## Table and bar

Use a table for a list with columns.

![A table with striped rows, bars and two columns at the right](./images/table.svg)

`columns` lines values up at the right, and drops the last ones when there is no room. `bar(part, whole, width, state)` draws a share as a line. Anything above zero fills at least one cell.

## Footer

![A footer with three keys and what they do](./images/footer.svg)

```ts
footer([{ key: '↑↓', does: 'move' }, { key: 'q', does: 'quit' }], width)
```

A key that doesn't fit whole is left out, with those after it.

## Screen

`stand` sets a screen to a height and puts the keys on the last row:

```ts
const screen = stand({ head, body, foot }, height)
```

When `screen.isTall` is true the body doesn't fit and has to scroll.
