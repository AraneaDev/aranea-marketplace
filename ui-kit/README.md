# AraneaDev UI kit

The house style of the AraneaDev tools, for their panes in Claude Code and for their terminal apps.

- `tokens.json` holds the colours, marks and signs. Change a colour here and nowhere else.
- `parts.ts` builds the header, tabs, tiles, panels, bars and footer as rows of text.
- `paint.ts` turns a segment into element properties, for Claude Code panes and Ink.
- `ansi.ts` turns a row into a line for a plain terminal.
- `generated/colours.rs` has the same colours for ratatui apps.

## Change the kit

1. Edit the kit, and raise `version` in `tokens.json`.
2. Run `npm run generate`, `npm run typecheck` and `npm test`.
3. Copy it into each tool that uses it.

Run `npm run sample:ui-kit` to see it in your own terminal, or add `-- light`, `-- dark256` or `-- basic` for another set.

## Copy it into a tool

```bash
npm run sync:ui-kit -- ../ariadne hooks/kit pane
```

Name every output the tool needs: `pane` for Claude Code, `ink`, `ansi` or `rust`, or `colours` for an app that keeps its own layout, such as Nekyia. Add `--js` for a tool that Node runs without a bundler, such as Argos. The folder belongs to the kit, so the sync refuses one that holds other files.

The sync also writes `scripts/check-ui-kit.mjs` into the tool. Run it in the tool's CI with the folder as its argument. It fails when a copied file was changed, removed or added there.

## Set a screen

Build the pane as `head`, `body` and `foot`, and give it to `stand` with the height of the pane. The keys then end up on the last row. When `isTall` is true the body has to scroll: put it in a `Box` with `overflowY="scroll"`, which Claude Code knows since 2.1.337.

Ask `isRoomy` whether there is space, and pass the answer to `tiles`, `panel`, `table` and `roomIn`. Roomy is the look: air around every title and text, two cells between tiles and a margin of two (`indent`). The tight form is for a low or narrow pane.

Use `panel` for text and short lists, and `table` for a list with columns.

A pane gets all of this from `readLook(lookPort($))`, read when it opens, and `frameOf(surface, props, narrowest)`, called when it draws. `readLook` also knows that Claude Code draws in 256 colours inside tmux, whatever `COLORTERM` says.

Never pass `$` itself to `readLook`. Older versions of Claude Code follow `$` only into functions in the same file, and refuse to load a pane that hands it to an import. Write `lookPort($)` in the file that registers the pane and return an object with the calls `LookPort` asks for. Spell every environment name out, in a `switch`. `hooks/register.tsx` in Kanon has an example.

When the tool is published to npm or installed by copying, check that the kit folder is in the package too. The tool's own tests run from the checkout and do not notice when it is missing.

## Draw a row

Draw what `groups(row)` returns, one element per group. A group with `press` is a button, and its `hotkey` works only while that button is drawn. Outside the terminal, give each `Text` the `mono` property. Claude Code knows it on `Text` since 2.1.299, and older versions refuse it on `Box`.

## Pick the colours

A pane calls `chooseForPane`, which uses the brand colours when Claude Code's theme is exactly `dark` or `light` in a terminal with true colour. Everything else gets Claude's own colours. A terminal app calls `chooseForTui`.
