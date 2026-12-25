import { ALLOWED } from './tokens.js'

/** The kinds of image a repository can have, with the size and what is allowed to move. */
const KINDS = {
  banner: { size: '1280x360', kilobytes: 60, moves: true },
  hero: { size: '640x560', kilobytes: 60, moves: true },
  lost: { size: '960x400', kilobytes: 60, moves: true },
  card: { size: '1200x630', kilobytes: 60, moves: false },
  screen: { size: null, kilobytes: 400, moves: false },
  diagram: { size: null, kilobytes: 100, moves: false },
} as const

export type ImageKind = keyof typeof KINDS

/** What is wrong with an image, or nothing. Taste is not measured here. */
export function checkImage(svg: string, kind: ImageKind): string[] {
  const { size, kilobytes, moves } = KINDS[kind]
  const problems: string[] = []
  if (!/<title>[^<]*\S[^<]*<\/title>/u.test(svg)) problems.push('It has no title, so a screen reader has nothing to say.')
  if (/<script|\son[a-z]+=|<foreignObject/iu.test(svg)) problems.push('It holds a script or an event handler.')
  if (/(?:href|src)="(?!#)|@import|url\((?!["']?#)/iu.test(svg)) problems.push('It loads something from outside the file.')
  for (const colour of new Set(svg.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/giu) ?? [])) {
    if (!ALLOWED.has(colour.toLowerCase())) problems.push(`The colour ${colour} is not in tokens.json.`)
  }
  const [, width, height] = /viewBox="0 0 ([\d.]+) ([\d.]+)"/u.exec(svg) ?? []
  if (size !== null && `${width}x${height}` !== size) problems.push(`It is ${width}x${height} and has to be ${size}.`)
  if (svg.length > kilobytes * 1000) problems.push(`It is ${Math.round(svg.length / 1000)} KB and may be ${kilobytes} KB.`)
  const isMoving = /animation|<animate/u.test(svg)
  if (isMoving && !moves) problems.push(`Nothing may move in a ${kind}.`)
  if (isMoving && !/@media\s*\(prefers-reduced-motion:\s*reduce\)/u.test(svg)) problems.push('Its movement does not stop with prefers-reduced-motion.')
  return problems
}
