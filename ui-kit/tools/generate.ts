import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

import { rust } from './rust'

/**
 * Writes the files that are made from tokens.json. A plugin's hooks module can
 * import TypeScript but no JSON, so the kit reads the tokens as a module.
 */
// `art` is for the banners of the doc-kit. A tool has no use for it.
const { art: _art, ...tokens } = JSON.parse(readFileSync(new URL('../tokens.json', import.meta.url), 'utf8')) as Parameters<typeof rust>[0] & { art: unknown }
writeFileSync(
  new URL('../tokens.ts', import.meta.url),
  `// Made from tokens.json by \`npm run generate:ui-kit\`. Change that file instead.\nexport const TOKENS = ${JSON.stringify(tokens, null, 2)} as const\n`,
)
writeFileSync(new URL('../generated/colours.rs', import.meta.url), rust(tokens))

// The pictures read the tokens through tokens.ts, so they are loaded once that file is written.
const { pictures } = await import('./manual')
const media = new URL('../docs/images/', import.meta.url)
mkdirSync(media, { recursive: true })
for (const [name, svg] of Object.entries(pictures())) writeFileSync(new URL(name, media), svg)
