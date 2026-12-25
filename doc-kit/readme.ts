import { dirname } from 'node:path/posix'

import type { Brand } from '../src/schema.js'

/** The markers around the parts of a README that are made. */
export const TOP = ['<!-- aranea-top:start -->', '<!-- aranea-top:end -->'] as const
export const END = ['<!-- aranea-end:start -->', '<!-- aranea-end:end -->'] as const

export type RepositoryBrand = Brand & { repository: string }

/** Where the banner of a tool is: beside its mark. */
export const bannerOf = (brand: Brand, mode: 'dark' | 'light'): string => `${brand.banner ?? dirname(brand.mark)}/banner${mode === 'light' ? '-light' : ''}.svg`

const badge = (text: string, image: string, link: string): string => `[![${text}](${image})](${link})`
const attribute = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')

/** The badges, in the order in which somebody decides to install: is it out, does it work, does it run here, may I use it. */
function badges(brand: RepositoryBrand): string[] {
  const { repository, platforms, workflow = 'ci.yml', branch = 'main', observatory } = brand
  const shield = 'https://img.shields.io'
  const look = 'labelColor=191d26'
  return [
    ...(brand.released === false ? [] : [badge('Release', `${shield}/github/v/release/${repository}?label=release&${look}&color=00744a`, `https://github.com/${repository}/releases`)]),
    badge('CI', `${shield}/github/actions/workflow/status/${repository}/${workflow}?branch=${branch}&label=CI&${look}`, `https://github.com/${repository}/actions/workflows/${workflow}`),
    ...(platforms === undefined ? [] : [badge(`Tested on ${platforms.replaceAll(' | ', ', ')}`, `${shield}/badge/tested%20on-${encodeURIComponent(platforms)}-5b3fe0?${look}`, `https://github.com/${repository}/actions/workflows/${workflow}`)]),
    badge('License', `${shield}/github/license/${repository}?label=license&${look}&color=5b3fe0`, 'LICENSE'),
    ...(observatory ? [badge('MCP Observatory', `https://mcpobservatory.com/servers/github:${repository}/badge.svg`, `https://mcpobservatory.com/servers/github:${repository}`)] : []),
  ]
}

/** The banner as the title of the page, the links and the badges. */
export function top(brand: RepositoryBrand): string {
  const base = brand.npm ? `https://raw.githubusercontent.com/${brand.repository}/${brand.branch ?? 'main'}/` : ''
  const links = ['[Install](#install)', ...(brand.docs ? [`[Documentation](${brand.docs})`] : []), `[${brand.page.endsWith('/tools') ? 'All tools' : 'Tool page'}](${brand.page})`]
  return [
    '<div align="center">', '',
    '<h1><picture>',
    `  <source media="(prefers-color-scheme: light)" srcset="${base}${bannerOf(brand, 'light')}">`,
    `  <img src="${base}${bannerOf(brand, 'dark')}" alt="${attribute(`${brand.name}: ${brand.promise}`)}" width="100%">`,
    '</picture></h1>', '',
    links.join(' · '), '',
    ...badges(brand), '',
    '</div>',
  ].join('\n')
}

/** The links a README ends with. `files` are the ones at the root of the repository. */
export function bottom(brand: RepositoryBrand, files: readonly string[]): string {
  const known = [['Changelog', 'CHANGELOG.md'], ['Contributing', 'CONTRIBUTING.md'], ['Security', 'SECURITY.md'], ['License', 'LICENSE']] as const
  const links = [...(brand.docs ? [`[Documentation](${brand.docs})`] : []), ...known.filter(([, file]) => files.includes(file)).map(([text, file]) => `[${text}](${file})`)]
  return ['', '---', '', links.join(' · '), '', 'See the other [Aranea tools](https://aranea.dev/tools).', ''].join('\n')
}

function between(readme: string, [start, end]: readonly [string, string], made: string): string {
  const from = readme.indexOf(start)
  const to = readme.indexOf(end)
  if (from < 0 || to < from) throw new Error(`Put ${start} and ${end} in README.md, where this part belongs.`)
  if (readme.lastIndexOf(start) !== from || readme.lastIndexOf(end) !== to) throw new Error(`${start} and ${end} may be in README.md only once.`)
  return `${readme.slice(0, from + start.length)}\n${made}\n${readme.slice(to)}`
}

/** A README with its made parts renewed. Everything outside the markers stays as it is. */
export const place = (readme: string, first: string, last: string): string => between(between(readme, TOP, first), END, last)
