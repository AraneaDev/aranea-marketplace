export const RELEASE_TAG = /^v?(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/;
export const RELEASE_DATE = /^\d{4}-\d{2}-\d{2}$/;
export type LocalSource = { type: 'local'; path: string };
// `path` is the directory that holds the plugin. Without it, the whole repository is the plugin.
export type GithubSource = { type: 'github'; repository: string; path?: string; commit: string; tag?: string; released?: string };
export type SiteOnlySource = { type: 'site-only' } | { type: 'site-only'; repository: string; commit: string; tag: string; released?: string };
export type Source = LocalSource | GithubSource | SiteOnlySource;

export type Locale = 'en' | 'nl';
export type SiteMapping = {
  page?: string;
  readme?: string;
  locales?: Partial<Record<Locale, string>>;
};
export type InstallationVariants = {
  fallback?: string;
};
export type NonInstallableInstallation = { type: 'non-installable' };
/** The moments the tools menu is grouped by, in its order. The same ones as on aranea.dev/tools. */
export const MOMENTS = {
  install: 'Before you install',
  start: 'Before the agent starts',
  build: 'While it builds',
  merge: 'Before you merge',
  live: 'Once it is live',
} as const;
export type Moment = keyof typeof MOMENTS;
/** One tool in the menu of every documentation site. */
export type MenuTool = { name: string; promise: string; href: string; mark: string };
export type MenuGroup = { title: string; tools: MenuTool[] };
/** What a tool's banner, README and documentation site say about it. */
export type Brand = {
  name: string;
  /** One line under the name: what it does for you. */
  promise: string;
  /** When you need it: its group in the tools menu. */
  moment?: Moment;
  /** False for a tool that stays out of the menu. */
  menu?: boolean;
  /** Where the repository keeps its mark. The banner is written beside it. */
  mark: string;
  /** The folder for the banner, when the mark lives with files that ship. */
  banner?: string;
  /** Its page on aranea.dev. */
  page: string;
  /** Its documentation site. */
  docs?: string;
  /** What the site and its share card are called, when that is not the name of the repository. */
  site?: { name: string; promise: string };
  /** Where the pages of that site are, when that is not `docs`. */
  folder?: string;
  platforms?: string;
  /** The workflow of the CI badge, when that is not `ci.yml`. */
  workflow?: string;
  /** The default branch, when that is not `main`. */
  branch?: string;
  /** False for a repository without releases. */
  released?: boolean;
  /** Whether MCP Observatory follows it. */
  observatory?: boolean;
  /** Whether npm shows the README too, which needs full addresses. */
  npm?: boolean;
};
export type CatalogEntry = {
  brand?: Brand;
  id: string;
  kind: 'skill' | 'plugin' | 'site';
  install?: string;
  source: Source;
  site: SiteMapping;
  installation?: InstallationVariants | NonInstallableInstallation;
};

export type Catalog = { marketplace: string; brands?: Array<Brand & { repository: string }>; entries: CatalogEntry[] };
export type ValidationProblem = string;

// GitHub plugins are emitted as `url` sources rather than the `github` shorthand:
// the shorthand clones over SSH first, which fails on machines without a GitHub
// key or with port 22 blocked. An https URL always clones over HTTPS, and `sha`
// pins the exact commit. `git-subdir` does the same for one directory, which keeps
// a repository's dependencies out of the installed plugin.
export type MarketplaceSource =
  | string
  | { source: 'url'; url: string; sha: string }
  | { source: 'git-subdir'; url: string; path: string; sha: string };
export type MarketplaceManifest = {
  $schema: string;
  name: string;
  owner: { name: string };
  metadata: { description: string };
  plugins: Array<{ name: string; source: MarketplaceSource }>;
};

export type SiteFeedEntry = {
  id: string;
  kind: CatalogEntry['kind'];
  install?: string;
  display: { page: string; readme: string };
  source: Source;
  version: { pin?: string; tag?: string; released?: string };
  /** Where a site can send a reader. Absent for an entry without its own repository. */
  links?: { repository: string; docs?: string };
  locales: Record<Locale, string>;
  installation: { marketplace: string; fallback?: string } | NonInstallableInstallation;
};
export type SiteFeed = {
  version: 1;
  marketplace: string;
  marketplaceUrl: string;
  manifestUrl: string;
  feedUrl: string;
  entries: SiteFeedEntry[];
  /** The tools menu of the documentation sites. */
  menu: MenuGroup[];
};

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
