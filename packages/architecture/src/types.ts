/** What a workspace is for. Its role decides what it may depend on and what it may hold. */
export type Role =
  | "core"
  | "domain"
  | "contracts"
  | "client"
  | "design"
  | "port"
  | "adapter"
  | "tooling"
  | "app"
  | "service";

/** Every role, in the order the rule lists them. */
export const ROLES: readonly Role[] = [
  "core",
  "domain",
  "contracts",
  "client",
  "design",
  "port",
  "adapter",
  "tooling",
  "app",
  "service",
];

/**
 * Whether one role may depend on another: `yes`, `types` (type imports
 * only), `dev` (development dependency, from specs and stories only) or `no`.
 */
export type Allowance = "yes" | "types" | "dev" | "no";

/** One broken rule, at one path. */
export interface Finding {
  /** The file or workspace, from the repository root. */
  path: string;
  /** The rule's name, as the message ends with it. */
  rule: string;
  /** What is wrong and what to do, in one sentence. */
  message: string;
}

/** One workspace: its folder, its name and its role, as its package.json declares them. */
export interface Workspace {
  folder: string;
  name: string;
  role: Role | null;
  /** Its dependencies by name, development ones apart. */
  dependencies: string[];
  devDependencies: string[];
}

/** The settings in `architecture.json` at the repository root. */
export interface Settings {
  /** Folders (globs) that have adopted the rule: every file in them is checked. */
  adopted: string[];
  /** Findings that exist today, as counts by rule and path, which may only fall. */
  known: Record<string, Record<string, number>>;
  /** Findings that stay warnings until the file is refactored, as counts by rule and path, which may only fall. */
  warnings: Record<string, Record<string, number>>;
  /** The files that may still break each Biome rule, which may only shrink. See `Baseline`. */
  baseline: Record<string, string[]>;
}

/** A logic or view file has fewer lines than this. */
export const LINE_CAP = 150;

/** One module a file reaches for, and whether it asks for types only. */
export interface ImportUse {
  specifier: string;
  typeOnly: boolean;
}

/** What the check reads: the repository's files, and how to read one. */
export interface Repository {
  /** Every tracked file, from the root. */
  files: readonly string[];
  /** A file's text. */
  read(path: string): string;
  workspaces: readonly Workspace[];
  settings: Settings;
  /** Files changed on this branch, which adopt the rule; null checks the adopted folders only. */
  changed: readonly string[] | null;
}
