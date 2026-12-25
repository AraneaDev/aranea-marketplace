import { cells } from '../cells'
import type { ColourSet } from '../colours'
import { paint } from '../paint'
import type { Row } from '../parts'
import { joined, placed, rectSvg, type Rect } from '../svg'

/** One terminal cell, and the ground a terminal of each kind has behind the kit. */
const CELL = { width: 10, height: 22 }
const MARGIN = { x: 2 * CELL.width, y: CELL.height }
const GROUND = { dark: '#08090b', light: '#ffffff' } as const satisfies Partial<Record<ColourSet, string>>
const FONTS = "ui-monospace, 'JetBrains Mono', 'Cascadia Mono', Menlo, 'DejaVu Sans Mono', monospace"

/** What is drawn as a shape: where it starts in its cell and how much of the cell it takes. */
const SHAPES: Readonly<Record<string, { y: number; height: number; width?: number }>> = {
  '▎': { y: 0, height: CELL.height, width: CELL.width / 4 },
  '━': { y: CELL.height / 2 - 1.5, height: 3 },
  '─': { y: CELL.height / 2 - 0.5, height: 1 },
}

const escape = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const rect = (x: number, y: number, width: number, height: number, fill: string): Rect => ({ x, y, width, height, fill })

/**
 * Rows of the kit as an SVG, on the grid a terminal would draw them on.
 * @param rows The rows, as the parts give them.
 * @param set The colours.
 * @param title What the picture shows, for a screen reader.
 */
export function picture(rows: readonly Row<unknown>[], set: keyof typeof GROUND, title: string): string {
  const wide = Math.max(0, ...rows.map((row) => row.reduce((sum, s) => sum + cells(s.text), 0)))
  const [width, height] = [wide * CELL.width + 2 * MARGIN.x, rows.length * CELL.height + 2 * MARGIN.y]
  const grounds: Rect[] = []
  const shapes: Rect[] = []
  const drawn: string[] = []
  for (const [line, row] of rows.entries()) {
    const y = MARGIN.y + line * CELL.height
    let x = MARGIN.x
    for (const segment of row) {
      const { color = GROUND[set], backgroundColor, bold } = paint(segment, set)
      const size = cells(segment.text) * CELL.width
      if (backgroundColor !== undefined) grounds.push(rect(x, y, size, CELL.height, backgroundColor))
      const text = segment.text.trim()
      const shape = SHAPES[text[0] ?? '']
      if (shape !== undefined && [...text].every((c) => c === text[0])) {
        shapes.push(rect(x, y + shape.y, shape.width ?? size, shape.height, color))
      } else if (text !== '') {
        const from = x + (segment.text.length - segment.text.trimStart().length) * CELL.width
        drawn.push(`<text x="${placed(text, from, CELL.width)}" y="${y + 16}" fill="${color}"${bold ? ' font-weight="700"' : ''}>${escape(text)}</text>`)
      }
      x += size
    }
  }
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">`,
    `<title>${escape(title)}</title>`,
    `<rect width="${width}" height="${height}" rx="8" fill="${GROUND[set]}"/>`,
    `<g font-family="${FONTS}" font-size="16.6" xml:space="preserve" shape-rendering="crispEdges">`,
    ...[...joined(grounds), ...joined(shapes)].map(rectSvg),
    ...drawn,
    '</g>',
    '</svg>',
    '',
  ].join('\n')
}
