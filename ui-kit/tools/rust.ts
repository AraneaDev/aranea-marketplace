interface Tokens {
  colours: Record<string, Record<string, string | null>>
  marks: Record<string, string>
  signs: Record<string, string>
}

const NAMED: Readonly<Record<string, string>> = {
  gray: 'DarkGray', redBright: 'LightRed', greenBright: 'LightGreen', yellow: 'Yellow', magentaBright: 'LightMagenta',
}

/**
 * The dark set in numbers of the 256-colour palette. Ratatui sends a colour as
 * it is given, so a hex value would reach a terminal that cannot show it. Picked
 * by hand: the nearest match of a dark blue-grey is a bright teal. The grounds
 * are greys, as the palette has no dark tints.
 */
const INDEXED: Readonly<Record<string, number>> = {
  text: 255, quiet: 245, quietSelected: 250, accent: 85, second: 147, good: 85, look: 180, wrong: 204,
  panel: 235, selected: 237, raised: 236, sunken: 233, stripe: 234, line: 238, added: 236, removed: 236, addedText: 85, removedText: 204,
}

function indexed(role: string): string {
  const number = INDEXED[role]
  if (number === undefined) throw new Error(`No number of the 256-colour palette for ${role}`)
  return `Color::Indexed(${number})`
}

const snake = (name: string): string => name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)

function colour(value: string | null): string {
  if (value === null) return 'Color::Reset'
  const name = NAMED[value]
  if (name !== undefined) return `Color::${name}`
  const rgb = [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16))
  if (rgb.some(Number.isNaN)) throw new Error(`No ratatui colour for ${value}`)
  return `Color::Rgb(${rgb.join(', ')})`
}

/** The tokens as a Rust module for the ratatui apps. Claude's theme keys are left out: they mean nothing there. */
export function rust(tokens: Tokens): string {
  const sets = Object.entries(tokens.colours).filter(([name]) => name !== 'claude')
  const roles = Object.keys(sets[0]?.[1] ?? {})
  const strings = (values: Record<string, string>): string[] =>
    Object.entries(values).map(([name, value]) => `    pub const ${name.toUpperCase()}: &str = "${value}";`)
  return [
    '// Made from tokens.json by `npm run generate:ui-kit`. Change that file instead.',
    '#![allow(dead_code)]',
    '',
    'use ratatui::style::Color;',
    '',
    '/// A colour for every role of the AraneaDev house style.',
    '#[derive(Debug, Clone, Copy, PartialEq, Eq)]',
    'pub struct Colours {',
    ...roles.map((role) => `    pub ${snake(role)}: Color,`),
    '}',
    ...sets.flatMap(([name, set]) => [
      '',
      `pub const ${name.toUpperCase()}: Colours = Colours {`,
      ...roles.map((role) => `    ${snake(role)}: ${name === 'dark256' ? indexed(role) : colour(set[role] ?? null)},`),
      '};',
    ]),
    '',
    '/// The mark of each tool, two cells wide.',
    'pub mod marks {',
    ...strings(tokens.marks),
    '}',
    '',
    '/// The sign of each state.',
    'pub mod signs {',
    ...strings(tokens.signs),
    '}',
    '',
  ].join('\n')
}
