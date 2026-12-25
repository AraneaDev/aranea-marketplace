# Put the kit in a tool

The kit isn't on npm. A script in the marketplace repository copies the files your tool needs, and the copy is committed with the tool.

## Copy the files

Clone the marketplace beside your tool, then run the sync with the tool's folder, the folder for the kit and the outputs you need:

```bash
git clone https://github.com/AraneaDev/aranea-marketplace
cd aranea-marketplace
npm ci
npm run sync:ui-kit -- ../my-tool src/kit pane
```

The folder belongs to the kit. The sync refuses one that holds other files.

## Choose an output

| Output | For | What you get |
|---|---|---|
| `pane` | a pane in Claude Code | colours, parts, `paint` and `readLook` |
| `ink` | an app built with Ink | colours, parts and `paint` |
| `ansi` | a plain terminal | colours, parts, `paint` and `ansi` |
| `svg` | a script that draws a terminal as an SVG | `joined`, `placed` and the cells |
| `colours` | a TypeScript app with its own layout | the colours and the choice between them |
| `rust` | a ratatui app | `colours.rs` |

You can name more than one, such as `pane ansi`.

Add `--js` when Node runs your tool without a bundler. Imports inside the kit then end in `.js`.

## Check the copy in CI

The sync also writes `scripts/check-ui-kit.mjs` and a `kit.json` with checksums. Run the script in your CI with the kit's folder:

```bash
node scripts/check-ui-kit.mjs src/kit
```

It fails when a copied file was changed, removed or added by hand. Make the change in the kit and sync again.

## Check the package

If you publish the tool, look inside the package for the kit's folder. Your tests run from the checkout, so they won't notice when it's missing.
