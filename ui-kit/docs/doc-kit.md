# README, banner and documentation site

Every AraneaDev repository opens with the same kind of banner, the same links and the same badges. Every documentation site has the same menu, start page and footer. The doc-kit in `aranea-marketplace/doc-kit` makes those parts, and you write the rest by the [rules for writing](writing.md).

![The banner of the Aranea marketplace: a spider on its thread in a web, with the name and the promise](./media/banner.svg)

## Give a tool its brand

Add a `brand` to the tool's entry in `catalog.yml`:

```yaml
brand:
  name: Minos
  promise: "See the edits that disappeared from the diff."
  mark: docs/media/mark.svg
  docs: https://minos.aranea.dev
  platforms: "Linux | macOS"
```

| Field | What it is |
| --- | --- |
| `name` | The name in the banner. A long name is drawn smaller. |
| `promise` | One line on what the tool does for you. A long one gets two lines, and one that would be too small on a phone is refused. |
| `mark` | The tool's own mark, as a path in its repository. The banner is written beside it. |
| `banner` | The folder for the banner, when the mark lives with files that ship. |
| `docs` | The address of the documentation site, if there is one. |
| `folder` | Where the pages are, when that is not `docs`. |
| `platforms` | The systems the tests run on. |
| `workflow` | The workflow of the CI badge, when that is not `ci.yml`. |
| `branch` | The default branch, when that is not `main`. |
| `observatory` | `true` adds the badge of MCP Observatory. |
| `npm` | `true` when npm shows the README too. Images then get full addresses. |

A repository that is not in the catalog has its brand in the `brands` list at the top of that file.

## Prepare the README

Put these markers where the made parts belong. Everything between them is replaced, and everything outside them stays yours.

```md
<!-- aranea-top:start -->
<!-- aranea-top:end -->

What the tool does for you, in a few sentences.

![What you see when you use it](docs/images/session.svg)

## Install

## Do a first task

<!-- aranea-end:start -->
<!-- aranea-end:end -->
```

`## Install` and at least one section after it are required, because those are what a visitor comes for. Sections on limits or upgrading are yours to add. Leave out numbers that go stale, such as how many tests there are.

## Copy the kit

```sh
npm run sync:doc-kit -- ../minos
```

This writes the banner in dark and light, fills the markers, and adds `scripts/check-doc-kit.mjs`. A repository with a `website/` folder also gets `website/kit/`, with the theme and the art of the site, and the card that a shared link shows. Running it again changes nothing.

Let the tool's CI run the check. It fails when a made part was edited by hand, when a section is missing, or when a text breaks a [rule for writing](writing.md#what-the-check-does):

```sh
node scripts/check-doc-kit.mjs
```

## Set up the site

`website/.vitepress/config.mjs` needs one call:

```js
import { defineDocs } from '../kit/define-docs.mjs'

export default defineDocs()
```

And `website/.vitepress/theme/index.mjs` one line. Add your own style sheet below it if the site needs one.

```js
export { default } from '../../kit/theme.mjs'
```

`docs/README.md` is the index on GitHub and the sidebar of the site. A page that is missing from it stops the build. Pages that Git ignores are left out. Say behind the link what the page is about; search engines and agents see that text:

```md
## Get started

- [Install Minos](install.md): what it needs, and how to add it to Claude Code
```

`defineDocs` takes these options:

| Option | What it does |
| --- | --- |
| `exclude` | Files and folders below the pages that stay off the site |
| `nav` | Entries in the menu before "All pages" |
| `markdown` | A function that receives the Markdown parser |
| `vite` | Extra Vite settings |
| `config` | Any other VitePress setting |

The date below a page comes from Git, so the workflow that builds the site needs `fetch-depth: 0`. The version in the menu comes from `.release-please-manifest.json`; add that file to the paths that start the workflow.

## What every page gets

- a description from the index, or else from its first paragraph, a canonical address and an entry in the sitemap
- a link to edit it on GitHub, and the date of its last change
- a Markdown copy at the same address with `.md`, and a button that copies it
- a button to the start page, in front of the search
- a menu with all Aranea tools, behind the name in the bar

The menu comes from the `menu` part of `generated/site-feed.json`. A page takes the newest one when it opens, so a new tool shows up without a sync. To add a tool, give its brand in `catalog.yml` a `moment` and put its mark in `doc-kit/marks`. `menu: false` keeps a tool out.

A site with its own VitePress settings, without `defineDocs`, puts `toolsTitle` from `define-docs.mjs` in `vite.resolve.alias` to get the menu.

`llms.txt` lists all pages for agents.
