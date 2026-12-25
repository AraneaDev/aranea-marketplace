# Change the kit

The kit lives in [`ui-kit`](../README.md) in the marketplace repository.

| File | What it does |
|---|---|
| `tokens.json` | the colours, marks and signs |
| `parts.ts` | builds rows from data |
| `cells.ts` | measures text in terminal cells |
| `colours.ts` | chooses a set of colours |
| `paint.ts` | turns a segment into element properties |
| `ansi.ts` | turns a row into a line for a plain terminal |
| `svg.ts` | puts a terminal's cells in an SVG |
| `look.ts` | asks Claude Code what a pane needs to know |

## Make a change

1. Edit the kit, and raise `version` in `tokens.json`.
2. Run `npm run generate`. It writes `tokens.ts`, `colours.rs` and the pictures in this manual.
3. Run `npm run typecheck` and `npm test`.
4. Sync the kit into each tool that uses it, and look at the result there.

CI runs the same commands and fails when a generated file wasn't committed.

## Look at it

```bash
npm run sample:ui-kit
npm run sample:ui-kit -- light
```

The other sets are `dark`, `dark256` and `basic`.

## Work on this manual

The pages are in `ui-kit/docs`, the site is in `website`:

```bash
npm --prefix website ci
npm --prefix website run dev
```

A new page also needs a line in `ui-kit/docs/README.md`. The build stops when it is missing.

The pictures come from `ui-kit/tools/manual.ts`. Change that file instead of an SVG.
