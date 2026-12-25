import type { Mark } from './mark.js'
import { fitted, outline } from './outline.js'
import type { Outline } from './outline.js'
import { ART } from './tokens.js'
import type { ArtColour, Mode } from './tokens.js'
import { web } from './web.js'
import type { WebShape } from './web.js'

/** What brand art needs to know of a tool. */
export interface ArtBrand {
  name: string
  promise: string
  mark: Mark
}

type Colours = Record<ArtColour, string>

/** When the parts of the opening start, in seconds. Everything has appeared within three. */
const OPENING = { rings: 0.2, mark: 0.5, markEnds: 1.9, name: 1.1, promise: 1.35 }

const STYLE = [
  '.d{stroke-dasharray:1 1.2;animation:draw .5s cubic-bezier(.6,0,.2,1) backwards}@keyframes draw{from{stroke-dashoffset:1.1}to{stroke-dashoffset:0}}',
  '.s{animation-duration:1.4s}',
  '.f{animation:show .8s backwards}@keyframes show{from{opacity:0}}',
  '.u{animation:rise .7s backwards}@keyframes rise{from{opacity:0;transform:translateY(10px)}}',
  '.go{stroke-dasharray:.05 .95;animation:run 9s linear infinite}@keyframes run{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}',
  '.w{animation:breathe 9s ease-in-out infinite}@keyframes breathe{50%{transform:scale(1.012) rotate(.5deg)}}',
  '.h{animation:sway 7s ease-in-out infinite}@keyframes sway{0%,100%{transform:rotate(-1.8deg)}50%{transform:rotate(1.8deg)}}',
  '@media (prefers-reduced-motion:reduce){*{animation:none!important}.go{display:none}}',
].join('')

const escape = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const n = (value: number): number => Math.round(value * 100) / 100
const delay = (seconds: number): string => ` style="animation-delay:${n(seconds)}s"`
const glow = (id: string, x: number, y: number, r: number, colour: string, strength: number): string =>
  `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}"><stop stop-color="${colour}" stop-opacity="${strength}"/><stop offset=".55" stop-color="${colour}" stop-opacity="${n(strength / 4)}"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>`

interface Sheet {
  width: number
  height: number
  title: string
  defs: string
  body: string
  /** Rounded corners, for an image that stands on its own. */
  corner?: number
  isStill?: boolean
}

const sheet = ({ width, height, title, defs, body, corner = 0, isStill = false }: Sheet): string =>
  [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">`,
    `<title>${escape(title)}</title>`,
    `<defs>${defs}<clipPath id="edge"><rect width="${width}" height="${height}" rx="${corner}"/></clipPath></defs>`,
    ...(isStill ? [] : [`<style>${STYLE}</style>`]),
    `<g clip-path="url(#edge)">`,
    body,
    '</g>',
    '</svg>',
    '',
  ].join('\n')

/** The web itself, with the lights that run along it. It fades away from its middle, and behind the text at `quiet`. */
function threads(shape: WebShape, c: Colours, mode: Mode, fade: number, size: { width: number; height: number }, quiet?: { x: number; y: number; rx: number; ry: number }): { defs: string; body: string } {
  const { spokes, rings } = web(shape)
  const area = `width="${size.width}" height="${size.height}"`
  const defs = [
    `<radialGradient id="fade" gradientUnits="userSpaceOnUse" cx="${shape.x}" cy="${shape.y}" r="${fade}"><stop stop-color="white"/><stop offset=".3" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="${quiet ? 0.1 : 0}"/></radialGradient>`,
    ...(quiet ? [`<radialGradient id="hush" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${n(quiet.x)} ${n(quiet.y)}) scale(${n(quiet.rx)} ${n(quiet.ry)})"><stop offset=".45" stop-opacity=".85"/><stop offset="1" stop-opacity="0"/></radialGradient>`] : []),
    `<mask id="reach" maskUnits="userSpaceOnUse" x="0" y="0" ${area}><rect ${area} fill="url(#fade)"/>${quiet ? `<rect ${area} fill="url(#hush)"/>` : ''}</mask>`,
  ].join('')
  const lights = [1, 3, 5].filter((k) => k < rings.length).map((k, i) =>
    `<path class="go" pathLength="1" stroke="${i === 1 ? c.second : c.accent}" stroke-width="2" stroke-linecap="round" style="animation-duration:${8 + i * 3}s" d="${rings[k]}"/>`)
  return {
    defs,
    body: `<g mask="url(#reach)" fill="none"><g class="w" style="transform-origin:${shape.x}px ${shape.y}px"><g stroke="${c.accent}" stroke-opacity="${mode === 'dark' ? 0.3 : 0.32}">${spokes.map((d) => `<path class="d s" pathLength="1" d="${d}"/>`).join('')}${rings.map((d, i) => `<path class="f"${delay(OPENING.rings + (i / rings.length) * 1.1)} d="${d}"/>`).join('')}</g>${shape.torn ? '' : lights.join('')}</g></g>`,
  }
}

/** The mark, written stroke by stroke. The spider hangs from its thread instead. */
function written({ strokes, accents, shape }: Mark, x: number, y: number, size: number, c: Colours): { defs: string; body: string } {
  if (shape) {
    const [left, top, width, height] = shape.box
    const scale = n(size / Math.max(width, height))
    return {
      defs: '',
      body: `<g class="h" style="transform-origin:${x}px -40px"><path d="M${x} -40V${n(y - size * 0.46)}" stroke="${c.accent}" stroke-width="2"/><path transform="translate(${n(x - (width * scale) / 2)} ${n(y - (height * scale) / 2)}) scale(${scale}) translate(${-left} ${-top})" fill="${c.accent}" d="${shape.d}"/></g>`,
    }
  }
  const step = Math.min(0.17, (OPENING.markEnds - OPENING.mark) / strokes.length)
  const drawn = strokes.map((s, i) => `<path class="d" pathLength="1" stroke-width="${s.width}"${delay(OPENING.mark + i * step)} d="${s.d}"/>`).join('')
  const place = `transform="translate(${n(x - size / 2)} ${n(y - size / 2)}) scale(${n(size / 64)})"`
  return {
    defs: `<linearGradient id="ink" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="64" y2="64"><stop stop-color="${c.accent}"/><stop offset="1" stop-color="${c.far}"/></linearGradient><filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>`,
    body: `<g ${place} fill="none" stroke="url(#ink)"><g opacity=".45" filter="url(#soft)">${drawn}</g>${drawn}</g><g ${place} class="f"${delay(OPENING.markEnds)} fill="${c.second}">${accents.join('')}</g>`,
  }
}

const text = (o: { d: string }, x: number, y: number, colour: string, start?: number): string =>
  `<g${start === undefined ? '' : ` class="u"${delay(start)}`}><path transform="translate(${n(x)} ${n(y)})" fill="${colour}" d="${o.d}"/></g>`

/** The promise on one line, or on two of about the same length when it is long. */
function lines(promise: string, room: number, largest: number, smallest: number): Outline[] | undefined {
  const one = fitted(promise, { largest, smallest, room })
  if (one) return [one]
  const all = promise.split(' ')
  const cuts = all.slice(1).map((_, i) => [all.slice(0, i + 1).join(' '), all.slice(i + 1).join(' ')])
  const even = cuts.sort(([a, b], [c, d]) => Math.abs(a!.length - b!.length) - Math.abs(c!.length - d!.length))[0]
  const drawn = even?.map((line) => fitted(line, { largest: smallest, smallest, room }))
  return drawn?.every((line) => line !== undefined) ? drawn : undefined
}

/** The name and the promise, sized to their room. A promise that would be too small to read on a phone is refused. */
function words({ name, promise }: ArtBrand, room: number, sizes: { name: number; promise: number; smallest: number }) {
  const title = fitted(name, { largest: sizes.name, smallest: 40, room, weight: 'bold', spacing: -0.028 })
  const line = lines(promise, room, sizes.promise, sizes.smallest)
  if (title === undefined) throw new Error(`The name "${name}" is too long for the image.`)
  if (line === undefined) throw new Error(`The promise "${promise}" is too long to stay readable on a phone.`)
  const leading = line[0]!.size * 1.3
  return { title, line, leading, height: title.size * 0.73 + 28 + line[0]!.size + leading * (line.length - 1), width: Math.max(title.width, ...line.map((l) => l.width)) }
}

/** The top of a README. */
export function banner(brand: ArtBrand, mode: Mode): string {
  const c = ART[mode]
  const [width, height, x, y, left] = [1280, 360, 214, 180, 412]
  // A phone shows the image 390 wide, which makes 11 of 36. Smaller than that nobody reads it.
  const { title, line, leading, height: block, width: wide } = words(brand, width - left - 56, { name: 108, promise: 38, smallest: 36 })
  const top = y - block / 2
  const net = threads({ x, y, reach: 1150, spokes: 17, rings: 11, hole: 126 }, c, mode, 1050, { width, height }, { x: left + wide / 2, y: y + 6, rx: wide * 0.72, ry: 160 })
  const mark = written(brand.mark, x, y, 176, c)
  return sheet({
    width, height, corner: 16,
    title: `${brand.name}: ${brand.promise}`,
    defs: glow('light', x, y, 620, c.accent, 0.2) + glow('dusk', 1250, 380, 560, c.second, 0.2) + net.defs + mark.defs,
    body: [
      `<rect width="${width}" height="${height}" fill="${c.ground}"/><rect width="${width}" height="${height}" fill="url(#light)"/><rect width="${width}" height="${height}" fill="url(#dusk)"/>`,
      net.body,
      ...(brand.mark.shape ? [] : [`<circle cx="${x}" cy="${y}" r="122" fill="${c.ground}" fill-opacity=".72"/>`]),
      mark.body,
      text(title, left, top + title.size * 0.73, c.ink, OPENING.name),
      ...line.map((l, i) => text(l, left + 4, top + block - leading * (line.length - 1 - i) - l.size * 0.24, c.quiet, OPENING.promise)),
    ].join('\n'),
  })
}

/** The mark in its web for the home page of a site, on the page's own ground. */
export function hero(brand: ArtBrand, mode: Mode): string {
  const c = ART[mode]
  const [width, height, x, y] = [640, 560, 320, 280]
  const net = threads({ x, y, reach: 330, spokes: 17, rings: 7, hole: 134 }, c, mode, 320, { width, height })
  const mark = written(brand.mark, x, y, 200, c)
  return sheet({ width, height, title: `The mark of ${brand.name} in the middle of a web`, defs: glow('light', x, y, 280, c.accent, 0.16) + net.defs + mark.defs, body: [`<rect width="${width}" height="${height}" fill="url(#light)"/>`, net.body, mark.body].join('\n') })
}

/** The page that does not exist: a web with a hole in it. */
export function lost(mode: Mode): string {
  const c = ART[mode]
  const [width, height, x, y] = [960, 400, 480, 200]
  const net = threads({ x, y, reach: 560, spokes: 17, rings: 9, hole: 90, torn: [0, 1, 2, 7, 8] }, c, mode, 470, { width, height })
  const number = outline('404', 150, { weight: 'bold', spacing: -0.03 })
  return sheet({ width, height, title: '404: a web with torn threads', defs: glow('light', x, y, 420, c.accent, 0.14) + net.defs, body: [`<rect width="${width}" height="${height}" fill="url(#light)"/>`, net.body, text(number, x - number.width / 2, y + 54, c.ink, OPENING.mark)].join('\n') })
}

/** The image a shared link shows. It is turned into a PNG, so it stands still. */
export function card(brand: ArtBrand & { address: string }): string {
  const c = ART.dark
  const [width, height, x, y] = [1200, 630, 600, 190]
  const { title, line, leading } = words(brand, width - 160, { name: 84, promise: 40, smallest: 36 })
  const net = threads({ x, y, reach: 1000, spokes: 17, rings: 9, hole: 134 }, c, 'dark', 900, { width, height }, { x, y: 470, rx: 560, ry: 150 })
  const mark = written(brand.mark, x, y, 190, c)
  const address = outline(brand.address, 24)
  const still = (svg: string): string => svg.replaceAll(/ class="[^"]*"/gu, '').replaceAll(/ style="animation[^"]*"/gu, '').replaceAll(/<path[^>]*stroke-linecap="round"[^>]*>/gu, '')
  return still(sheet({
    width, height, isStill: true,
    title: `${brand.name}: ${brand.promise}`,
    defs: glow('light', x, y, 620, c.accent, 0.2) + glow('dusk', 1180, 660, 620, c.second, 0.22) + net.defs + mark.defs,
    body: [
      `<rect width="${width}" height="${height}" fill="${c.ground}"/><rect width="${width}" height="${height}" fill="url(#light)"/><rect width="${width}" height="${height}" fill="url(#dusk)"/>`,
      net.body,
      ...(brand.mark.shape ? [] : [`<circle cx="${x}" cy="${y}" r="128" fill="${c.ground}" fill-opacity=".72"/>`]),
      mark.body,
      text(title, x - title.width / 2, 426, c.ink),
      ...line.map((l, i) => text(l, x - l.width / 2, 486 + i * leading, c.quiet)),
      text(address, x - address.width / 2, 584, c.accent),
    ].join('\n'),
  }))
}
