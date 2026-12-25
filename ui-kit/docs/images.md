# Rules for images

An image in a README or a manual is one of three kinds. Each kind has its own look, so a reader knows at once whether it shows a brand, a screen or an idea.

| Kind | Looks like | Moves |
| --- | --- | --- |
| Brand art | A web with the mark in it | Yes, except the share card |
| Screen | The cell grid of a terminal or a pane | No |
| Diagram | Panels joined by threads | No |

## All images

- Code makes them. A changed colour or name is one command, never an evening in a drawing program.
- Colours come from `tokens.json`, and from nowhere else.
- There is a dark and a light version.
- Text has a contrast of at least 4.5 to 1, and is at least 11 pixels high when the image is 390 pixels wide.
- The data is made up. No real paths, names or projects.
- The SVG has a title, and the page gives it an alt text that says what there is to see.
- No scripts, no event handlers, and nothing loaded from another address.

## Brand art

![The start page art: the spider of Aranea on its thread in a web](../../website/kit/hero.svg)

| Image | Size | Where |
| --- | --- | --- |
| Banner | 1280 × 360 | On top of the README |
| Start page | 640 × 560 | Beside the title of the site |
| 404 | 960 × 400 | On the page that does not exist |
| Share card | 1200 × 630 | Where somebody shares a link |

The web spins out, the mark is written stroke by stroke, and the text follows. All of it has appeared within three seconds. After that only lights run along the threads and the web moves a little. With reduced motion switched on, the image is complete and still from the start.

Text is drawn as shapes, so it looks the same without the font. A file is at most 60 KB.

## Screens

A screen is drawn on the cell grid of the kit, like the pictures in this manual. It shows one thing the reader is about to do. Cut away what the text does not mention. [Parts](./parts.md) lists what you can draw with.

An SVG uses the monospaced font the reader has, and those differ in width. Text that merely follows on slides out of its card. Sync the `svg` output and let it place every character:

```ts
import { joined, placed, rectSvg } from './kit/svg'

const grounds = joined(cells).map(rectSvg) // touching grounds become one, without a seam
const text = `<text x="${placed('SUBAGENT', 40, 7.8)}" y="36">SUBAGENT</text>`
```

Look at the result in two fonts, and at the size the page shows it.

## Diagrams

Use a diagram for how things relate, and a list for steps. Panels have the edges of the kit, threads join them, and the image is 880 wide. Label a thread when its direction alone does not explain it.

## Check an image

`checkImage` in `doc-kit/check-image.ts` measures what can be measured: the title, the size, the colours, movement, and anything that would load or run. The command that copies the kit refuses an image that fails.

```ts
import { checkImage } from './doc-kit/check-image.js'

checkImage(svg, 'diagram') // a list of what is wrong, or an empty one
```

Contrast, made-up data and whether a picture explains anything are still for a person to judge.
