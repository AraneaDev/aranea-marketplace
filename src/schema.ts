export const RELEASE_TAG = /^v?(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/;
export type LocalSource = { type: 'local'; path: string };
// `path` is the directory that holds the plugin. Without it, the whole repository is the plugin.
export type GithubSource = { type: 'github'; repository: string; path?: string; commit: string; tag?: string };
export type SiteOnlySource = { type: 'site-only' } | { type: 'site-only'; repository: string; commit: string; tag: string };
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
export type CatalogEntry = {
  id: string;
  kind: 'skill' | 'plugin' | 'site';
  install?: string;
  source: Source;
  site: SiteMapping;
  installation?: InstallationVariants | NonInstallableInstallation;
};

export type Catalog = { marketplace: string; entries: CatalogEntry[] };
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
  version: { pin?: string; tag?: string };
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
};

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
