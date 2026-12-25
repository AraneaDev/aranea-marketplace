# A terminal app

## Plain terminal

Sync the `ansi` output. `ansi` turns a row into a line with colour codes:

```ts
const set = chooseForTui({ depth: colorDepth(process.env) })
const noColor = process.env.NO_COLOR !== undefined

for (const row of rows) console.log(ansi(row, set, { noColor }))
```

Argos uses this for `argos tui`.

## Ink

Sync the `ink` output and draw each row with `groups` and `paint`. `paint` gives the `color`, `backgroundColor` and `bold` that Ink's `Text` takes.

## Only the colours

An app that already has its own layout can take the colours alone. Nekyia does this with the `colours` output:

```ts
const { COLORTERM, TERM, WT_SESSION } = process.env
const kit = COLOURS[chooseForTui({ depth: colorDepth({ COLORTERM, TERM, WT_SESSION }) })]
```

A colour can be `null`, which means that the terminal's own colour stays.

## Rust

Sync the `rust` output for a ratatui app. You get one file with the sets `DARK`, `LIGHT`, `DARK256` and `BASIC`:

```bash
npm run sync:ui-kit -- ../my-app src/tui/kit rust
```

```rust
#[path = "kit/colours.rs"]
mod colours;

use colours::DARK;
use ratatui::style::Style;

let title = Style::new().fg(DARK.second);
```

The Rust file holds colours only. Choosing between the sets and drawing the widgets is up to the app. Theseus and Phrourion are examples.
