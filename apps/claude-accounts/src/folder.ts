// biome-ignore-all lint/suspicious/noImplicitAnyLet: baseline in architecture.json
/**
 * An account's own folder and its links into the shared folder, the
 * `~/.claude` folder Claude Code uses without `CLAUDE_CONFIG_DIR`. Every
 * link is checked before any is made.
 */
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  statSync,
  symlinkSync,
} from "node:fs";
import { join, resolve } from "node:path";

import {
  claudeMarkdownImports,
  linkAction,
  sharedItems,
  type Observed,
  type SharedItem,
} from "./accounts";
import { Stop } from "./stop";

/** The folder the accounts share, the one Claude Code uses without CLAUDE_CONFIG_DIR. */
export function sharedFolder(home: string): string {
  return join(home, ".claude");
}

/** What is at a path now: nothing, a link and its target, or something else. */
export function observe(path: string): Observed {
  let stat;
  try {
    stat = lstatSync(path);
  } catch {
    return { kind: "missing" };
  }
  return stat.isSymbolicLink()
    ? { kind: "link", target: readlinkSync(path) }
    : { kind: "other" };
}

/** The shared items: the fixed list, and the files the shared `CLAUDE.md` imports from its folder. */
export function linkedItems(shared: string): SharedItem[] {
  let imports: string[] = [];
  try {
    imports = claudeMarkdownImports(
      readFileSync(join(shared, "CLAUDE.md"), "utf8"),
    );
  } catch {
    imports = [];
  }
  return [
    ...sharedItems,
    ...imports.map((name) => ({ name, kind: "file" as const })),
  ];
}

/** A file is linked only when the shared folder has it. */
export function wanted(item: SharedItem, shared: string): boolean {
  return item.kind === "directory" || existsSync(join(shared, item.name));
}

/** A path with every link in it followed, so an alias of a folder compares equal to it. */
function canonical(path: string): string {
  return existsSync(path) ? realpathSync(path) : resolve(path);
}

function checkFolder(folder: string, home: string) {
  const own = canonical(folder);
  if (own === canonical(sharedFolder(home)) || own === canonical(home))
    throw new Stop(
      `${folder} is the shared folder or the home folder. Give the account its own folder.`,
    );
  const observed = observe(folder);
  if (observed.kind !== "missing" && !statSync(folder).isDirectory())
    throw new Stop(
      `${folder} exists and is not a folder. Move it away, then run again.`,
    );
}

/** Step 1 of add: the folder and its links. Checks every link before it makes one. */
export function makeLinks(folder: string, home: string): string {
  checkFolder(folder, home);
  const shared = sharedFolder(home);
  const items = linkedItems(shared).filter((item) => wanted(item, shared));
  const plans = items.map((item) => {
    const path = join(folder, item.name);
    const target = join(shared, item.name);
    return { item, path, target, action: linkAction(observe(path), target) };
  });
  const refused = plans.find((plan) => plan.action === "refuse");
  if (refused)
    throw new Stop(
      `${refused.path} exists and is not a link to ${refused.target}. Move it away, then run add again.`,
    );
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  let made = 0;
  for (const plan of plans) {
    // A shared folder is made again when it is gone, so a kept link does not point at nothing.
    if (plan.item.kind === "directory")
      mkdirSync(plan.target, { recursive: true, mode: 0o700 });
    if (plan.action !== "create") continue;
    symlinkSync(plan.target, plan.path);
    made++;
  }
  return `${plans.length} shared links in place (${made} new)`;
}
