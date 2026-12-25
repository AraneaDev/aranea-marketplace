<!-- aranea-top:start -->
<div align="center">

<h1><picture>
  <source media="(prefers-color-scheme: light)" srcset="ui-kit/docs/media/banner-light.svg">
  <img src="ui-kit/docs/media/banner.svg" alt="Aranea marketplace: The web every Aranea plugin hangs from." width="100%">
</picture></h1>

[Install](#install) · [Documentation](https://ui-kit.aranea.dev) · [All tools](https://aranea.dev/tools)

[![CI](https://img.shields.io/github/actions/workflow/status/AraneaDev/aranea-marketplace/validate.yml?branch=main&label=CI&labelColor=191d26)](https://github.com/AraneaDev/aranea-marketplace/actions/workflows/validate.yml)
[![License](https://img.shields.io/github/license/AraneaDev/aranea-marketplace?label=license&labelColor=191d26&color=5b3fe0)](LICENSE)

</div>
<!-- aranea-top:end -->

One catalog, from which the install manifest, the site and every install block are spun.

> **Aranea** is Latin for a spider, and for the web it spins. A web is one
> thread laid down once and held under tension everywhere it is anchored: pull
> one strand and the whole of it answers.

That is the whole design. One file is written by hand, and everything that tells
somebody how to install an Aranea plugin is drawn from it.

**TL;DR:** `catalog.yml` lists every plugin, skill and site-only tool. From it come the Claude
Code marketplace manifest, the feed the Aranea site builds its install blocks from, and the
install block in each plugin's README. A scheduled workflow moves each plugin's pin to its
latest release and merges the change once validation passes. The [UI kit](#ui-kit) that gives
the tools one look lives here too.

For tools with a GitHub release, `catalog.yml` stores the stable release tag and the
full Git commit SHA together. The same scheduled update tracks site-only tools with
a repository, commit and tag. These tools stay out of the Claude install manifest.
Aranea reads `version.tag` and `version.pin` from `generated/site-feed.json` on
each build. Entries without release metadata have no version label.

## Install

```sh
claude plugin marketplace add https://github.com/AraneaDev/aranea-marketplace
claude plugin install <name>@aranea
```

What there is to install, and what each one does, is on the site:
[tools](https://aranea.dev/tools) and
[skills](https://aranea.dev/skills). It is not listed here, because a second
copy of the catalog is the copy that goes stale.

Every GitHub plugin is listed as an `https` git URL pinned to a commit, so Claude Code clones
it over HTTPS at exactly that commit. It needs no SSH key and does not care whether port 22
is open.

## What it holds

Three kinds of entry, each with its own place:

- **Plugins** live in their own repositories. The catalog names the repository and pins the
  commit of a release.
- **Skills** live here, under `plugins/<id>/`. Each is a real plugin root, with
  `.claude-plugin/plugin.json` and `skills/<id>/SKILL.md`, and installs from this
  repository's `main`.
- **Site-only tools** have their own setup, such as standalone CLIs and MCP servers.
  They appear in the site feed, with installation instructions on their tool pages,
  and are excluded from the Claude Code plugin manifest and README install blocks.

## UI kit

![A sample screen drawn with the kit: a header, tabs, four tiles, a table and the keys on the last row](ui-kit/docs/images/screen-dark.svg)

Every Aranea tool with a pane or a terminal app takes its look from [`ui-kit/`](ui-kit): the
colours, the marks, and the parts that draw tiles, tables and keys. It works in dark and light,
and falls back to Claude Code's own colours when the background isn't known.

Ten tools use it. Each holds its own copy with checksums, so a tool never waits for the kit, and
its CI notices when somebody edits the copy.

The manual is at [ui-kit.aranea.dev](https://ui-kit.aranea.dev). To put the kit in a tool:

```sh
npm run sync:ui-kit -- ../my-tool src/kit pane
```

## Doc-kit

The banner above, the badges, the links at the end and the documentation sites come from
[`doc-kit/`](doc-kit). A tool's name, promise and mark stand in `catalog.yml`; the kit draws the
rest, and leaves the text you write by hand alone.

```sh
npm run sync:doc-kit -- ../my-tool
```

The manual has the [README and site](https://ui-kit.aranea.dev/doc-kit.html), the
[rules for writing](https://ui-kit.aranea.dev/writing.html) and the
[rules for images](https://ui-kit.aranea.dev/images.html).

## What is generated

For the marketplace, `catalog.yml` is the only file edited by hand. `npm run generate` writes
the rest, and CI fails if the checked-in copies differ from what the catalog produces:

| File | Read by |
|---|---|
| [`generated/marketplace.json`](https://raw.githubusercontent.com/AraneaDev/aranea-marketplace/main/generated/marketplace.json), mirrored to `.claude-plugin/marketplace.json` | Claude Code |
| [`generated/site-feed.json`](https://raw.githubusercontent.com/AraneaDev/aranea-marketplace/main/generated/site-feed.json) | the Aranea site, on every build |
| [`generated/readme-snippets.json`](https://raw.githubusercontent.com/AraneaDev/aranea-marketplace/main/generated/readme-snippets.json) | the README synchronization |

These are the default-branch URLs, and they are stable. The site fetches the feed when it
builds and refuses to build on a feed it cannot fetch or validate, so it never falls back to
a stale copy.

## Pins follow releases

Every six hours, `Bump plugin pins` checks the latest published release of each tracked
GitHub tool. It accepts stable tags such as `v1.2.3` or `1.2.3` and only moves a pin
to a commit ahead of the current one. Plugins must also have a versioned
`.claude-plugin/plugin.json` at that commit.

Every move goes into one pull request, `bump/plugin-pins`, which merges itself once
`validate` passes. Nothing in the plugin repositories has to know this happens, and a
repository added to the catalog is covered from its first release. The version Claude Code
shows comes from the plugin's own `plugin.json` at the pinned commit, so it moves with the
pin.

The workflow runs as a GitHub App, because a pull request opened with the workflow's own token
triggers no other workflow, and `validate` would never report. The App needs contents and pull
requests write access on this repository. Its credentials live in the `marketplace-pin-bump`
environment as `PIN_BUMP_APP_ID` and `PIN_BUMP_APP_PRIVATE_KEY`. That environment has no
required reviewers, so a run can finish on its own, and only deploys from protected branches.

## README install blocks

Each plugin README carries its install block between two markers:

```text
<!-- aranea-install:start -->
<!-- aranea-install:end -->
```

`Synchronize marketplace READMEs` keeps what sits between them equal to the generated
snippet. It never touches anything outside the markers, and it never writes without
somebody saying so:

- A push to `main` that changes the catalog or the snippets runs a dry-run and reports which
  READMEs would change. That makes no write.
- A manual run with `approve: true`, approved on the protected `marketplace-readme-sync`
  environment, opens one pull request per README that differs, and reuses it on the next
  run.

Write mode signs in as a GitHub App installed only on the cataloged repositories, with
contents and pull requests write access. Its credentials are the `README_SYNC_APP_ID`,
`README_SYNC_APP_INSTALLATION_ID` and `README_SYNC_APP_PRIVATE_KEY` secrets on that
environment. GitHub rejects secret names that start with `GITHUB_`, which is why they do
not. Site-only entries have no install command, and no block.

## Adding an entry

A plugin in its own repository:

1. Add a `kind: plugin` entry with `source: { type: github, repository: …, commit: "…", tag: "v1.2.3" }`,
   pinned to the commit of a release.
   When the plugin is one directory of the repository, put `path: <directory>` before
   `repository`. Only that directory is installed, without the repository's dependencies.
2. Give it the English route `/tools/<id>` and Dutch route `/nl/tools/<id>`.
3. Put the install markers in its README, and install the README App on the repository.

A skill that lives here:

1. Add `plugins/<id>/.claude-plugin/plugin.json` and `plugins/<id>/skills/<id>/SKILL.md`.
2. Add a `kind: skill` entry with `source: { type: local, path: plugins/<id> }` and both
   `/skills/<id>` (English) and `/nl/skills/<id>` (Dutch) routes.

A site-only tool takes `kind: site`, `source: { type: site-only }`, no `install`, and
`installation: { type: non-installable }`.

Then run `npm run generate`, commit the catalog and what it generated together, and open a
pull request.

The site needs the entry's pages, in Dutch and English, at the routes the catalog names. Its
build checks both ways: an entry without its pages fails it, and so does a page without an
entry. Merge the catalog first, then add the pages and publish. The site only builds when it
is published, so nothing breaks in between.

## Development

```sh
npm ci
npm test                   # vitest
npm run typecheck
npm run validate           # the catalog and every local plugin layout
npm run generate           # rewrite generated/ from catalog.yml, and the UI kit's files and pictures
npm run validate:manifest  # the manifest against Claude Code's marketplace contract
npm run sample:ui-kit      # the UI kit in your own terminal
```

Generated files are never edited by hand. Change `catalog.yml`, the plugin sources or the UI
kit's `tokens.json` and regenerate.

## Preparing bundled skill updates

The Aranea site repository holds the canonical skill instructions and shared
agent definitions. In that checkout, run:

```bash
node --import tsx scripts/export-marketplace-skills.ts --out=/path/to/aranea-marketplace
```

This prepares `plugins/<id>/skills/<id>/`, bundled prompt references and native
Claude agents under `plugins/<id>/agents/`. Review and commit those generated
copies together with the catalogue and generated feed. Edit the canonical source
for subsequent changes, then export again. Codex bundles are generated by the
site from that same source and linked on each skill page.

### Google Antigravity CLI

Each standalone skill also exports a native plugin under `antigravity/<id>/`,
including its own inspection agents. For example, from this checkout, validate
the documentation plugin and then install it if you want to use it.

```bash
agy plugin validate ./antigravity/documentation-verification --strict
agy plugin install ./antigravity/documentation-verification
```

The [skills catalogue](https://aranea.dev/skills) provides individual ZIP files
and installation commands. Run `agy plugin validate <directory> --strict` after
exporting. The site builds its [agy marketplace manifest](https://aranea.dev/plugins/antigravity/marketplace.json)
from the same sources as the downloadable archives.

Each plugin carries its own license in its own repository.

<!-- aranea-end:start -->

---

[Documentation](https://ui-kit.aranea.dev) · [License](LICENSE)

See the other [Aranea tools](https://aranea.dev/tools).

<!-- aranea-end:end -->
