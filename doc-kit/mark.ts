/** One stroke of a mark, in the mark's own 64 by 64 units. */
export interface Stroke {
  d: string
  width: number
}

/** A tool's mark, taken apart so that it can be written stroke by stroke. */
export interface Mark {
  strokes: Stroke[]
  /** The small pieces in the second colour, as elements without a colour. */
  accents: string[]
  /** A mark that is one filled shape, such as the spider, with the box it is drawn in. */
  shape?: { d: string; box: [number, number, number, number] }
}

const attribute = (tag: string, name: string): string | undefined => new RegExp(`\\s${name}="([^"]*)"`, 'u').exec(tag)?.[1]

/**
 * Reads a mark from its SVG. The file stays the tool's own; this knows how the
 * marks are drawn and says so when one is drawn in another way.
 */
export function readMark(svg: string): Mark {
  const strokes: Stroke[] = []
  const accents: string[] = []
  const fills: string[] = []
  const group = /<g\b[^>]*stroke-width="[^"]*"[^>]*>/u.exec(svg)?.[0]
  for (const [tag] of svg.matchAll(/<(?:path|circle)\b[^>]*>/gu)) {
    const d = attribute(tag, 'd')
    const fill = attribute(tag, 'fill')
    const isFilled = fill !== undefined && fill !== 'none'
    if (d === undefined) {
      const [cx, cy, r] = ['cx', 'cy', 'r'].map((name) => attribute(tag, name))
      accents.push(`<circle cx="${cx}" cy="${cy}" r="${r}"/>`)
    } else if (isFilled) fills.push(d)
    else {
      if (/m/u.test(d)) throw new Error('A mark has to start each stroke with an absolute M, so that it can be split.')
      const width = Number(attribute(tag, 'stroke-width') ?? (group && attribute(group, 'stroke-width')))
      for (const [part] of d.matchAll(/M[^M]+/gu)) strokes.push({ d: part.trim(), width })
    }
  }
  if (strokes.length > 0) return { strokes, accents: [...accents, ...fills.map((d) => `<path d="${d}"/>`)] }
  const box = [...svg.matchAll(/viewBox="([^"]+)"/gu)].at(-1)?.[1]?.split(/\s+/u).map(Number)
  if (fills[0] === undefined || box?.length !== 4) throw new Error('The mark has no strokes and no shape.')
  return { strokes, accents, shape: { d: fills.join(''), box: box as [number, number, number, number] } }
}
