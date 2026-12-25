import { readFileSync } from 'node:fs'

/** The colours of brand art, from the same file as the colours of the UI kit. */
export type Mode = 'dark' | 'light'
export type ArtColour = 'ground' | 'ink' | 'quiet' | 'accent' | 'far' | 'second' | 'line'

const tokens = JSON.parse(readFileSync(new URL('../ui-kit/tokens.json', import.meta.url), 'utf8')) as {
  colours: Record<string, Record<string, string | null>>
  art: Record<Mode, Record<ArtColour, string>>
}

export const ART = tokens.art

/** Every colour an image may have. */
export const ALLOWED: ReadonlySet<string> = new Set(
  [...Object.values(tokens.colours), ...Object.values(tokens.art)].flatMap((set) => Object.values(set)).filter((c): c is string => c?.startsWith('#') ?? false),
)
