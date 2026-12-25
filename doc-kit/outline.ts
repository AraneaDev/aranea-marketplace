import { readFileSync } from 'node:fs'
import opentype from 'opentype.js'

const load = (file: string) => {
  const bytes = readFileSync(new URL(`fonts/${file}`, import.meta.url))
  return opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
}
const FONTS = { regular: load('inter-regular.ttf'), bold: load('inter-bold.ttf') }

/** A text as a shape, so it looks the same on a computer without the font. */
export interface Outline {
  d: string
  width: number
  size: number
}

/** The outline of a text, with its baseline at 0. `spacing` is in shares of the size. */
export function outline(text: string, size: number, { weight = 'regular' as keyof typeof FONTS, spacing = 0 } = {}): Outline {
  const font = FONTS[weight]
  const options = { letterSpacing: spacing, kerning: true }
  return { d: font.getPath(text, 0, 0, size, options).toPathData(1), width: font.getAdvanceWidth(text, size, options), size }
}

/** The largest outline that fits a width, or none when even the smallest does not. */
export function fitted(text: string, { largest, smallest, room, ...look }: { largest: number; smallest: number; room: number; weight?: keyof typeof FONTS; spacing?: number }): Outline | undefined {
  for (let size = largest; size >= smallest; size -= 1) {
    const drawn = outline(text, size, look)
    if (drawn.width <= room) return drawn
  }
  return undefined
}
