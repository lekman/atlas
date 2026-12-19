/**
 * What each account folder links to the shared folder (`~/.claude`), what
 * it keeps for itself, and whether a link may be made. Nothing here reads a
 * file, so each rule is tested on plain values.
 */
/** One item every account folder links to the shared folder (`~/.claude`). */
export interface SharedItem {
  name: string;
  /** A directory is created in the shared folder when it is missing; a file is linked only when it exists. */
  kind: "directory" | "file";
}

/**
 * What the account folders share, by a symbolic link to the same name in
 * the shared folder. `projects/` is what lets `claude --resume` continue a
 * conversation under another account.
 */
export const sharedItems: readonly SharedItem[] = [
  { name: "projects", kind: "directory" },
  { name: "plugins", kind: "directory" },
  { name: "skills", kind: "directory" },
  { name: "rules", kind: "directory" },
  { name: "hooks", kind: "directory" },
  { name: "commander", kind: "directory" },
  { name: "file-history", kind: "directory" },
  { name: "todos", kind: "directory" },
  { name: "routines", kind: "directory" },
  { name: "scripts", kind: "directory" },
  { name: "settings.json", kind: "file" },
  { name: "CLAUDE.md", kind: "file" },
  { name: "commander.json", kind: "file" },
  { name: "history.jsonl", kind: "file" },
];

/**
 * What each folder keeps for itself and never links: the session records
 * (the folder a record is in is how Atlas knows a session's account), the
 * login and the account it names.
 */
export const perFolderItems: readonly string[] = [
  "sessions",
  ".claude.json",
  ".credentials.json",
  "shell-snapshots",
  "session-env",
];

/**
 * The files `CLAUDE.md` imports from its own folder, by the first part of
 * each relative `@path`. A linked `CLAUDE.md` resolves its imports in the
 * account folder, so these are linked too. Imports from the home folder
 * (`@~/…`) or an absolute path need no link. Lines in a fenced code block
 * are not imports; a fence ends only at a fence of the same character and
 * at least the same length.
 */
export function claudeMarkdownImports(text: string): string[] {
  const found = new Set<string>();
  let fence: string | null = null;
  for (const line of text.split("\n")) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (!fence && marker) {
      fence = marker;
      continue;
    }
    if (fence) {
      // A fence closes only with the same character, at least as many, and nothing after it.
      if (
        marker !== undefined &&
        marker[0] === fence[0] &&
        marker.length >= fence.length &&
        line.trim() === marker
      )
        fence = null;
      continue;
    }
    for (const match of line.matchAll(/(?:^|\s)@([^\s`]+)/g)) {
      const path = match[1];
      if (!path || path.startsWith("~") || path.startsWith("/")) continue;
      const first = path.replace(/^\.\//, "").split("/")[0];
      if (!first || first === "." || first === "..") continue;
      if (!/\.md$/i.test(path) && !path.includes("/")) continue;
      if (perFolderItems.includes(first)) continue;
      if (sharedItems.some((item) => item.name === first)) continue;
      found.add(first);
    }
  }
  return [...found].sort();
}

/** What is at a path in the account folder now. */
export type Observed =
  | { kind: "missing" }
  | { kind: "link"; target: string }
  | { kind: "other" };

/** What to do with one shared item. */
export type LinkAction = "create" | "keep" | "refuse";

/** A link is created where nothing is, kept where it is already right, and nothing else is ever replaced. */
export function linkAction(observed: Observed, expected: string): LinkAction {
  if (observed.kind === "missing") return "create";
  if (observed.kind === "link" && observed.target === expected) return "keep";
  return "refuse";
}
