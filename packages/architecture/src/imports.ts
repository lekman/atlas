import type { ImportUse } from "./types";

const DYNAMIC = /\b(?:import|require)\(\s*["']([^"']+)["']\s*\)/g;

/** The quoted text right after the last `from` in a statement, without a pattern that backtracks. */
const fromOf = (statement: string): string | null => {
  const at = statement.lastIndexOf("from");
  if (at < 0) return null;
  const rest = statement.slice(at + 4).trimStart();
  const quote = rest[0];
  if (quote !== '"' && quote !== "'") return null;
  const end = rest.indexOf(quote, 1);
  return end > 1 ? rest.slice(1, end) : null;
};

/** A bare `import "x"`: the quoted text right after the keyword. */
const bareOf = (statement: string): string | null => {
  const rest = statement.slice("import".length).trimStart();
  const quote = rest[0];
  if (quote !== '"' && quote !== "'") return null;
  const end = rest.indexOf(quote, 1);
  return end > 1 ? rest.slice(1, end) : null;
};

/** Each import or export statement, joined across the lines it spans. */
const statements = (text: string): string[] => {
  const found: string[] = [];
  let open: string[] | null = null;
  for (const line of text.split("\n")) {
    const trimmed = line.trimStart();
    if (!open && /^(?:import|export)\b/.test(trimmed)) open = [];
    if (!open) continue;
    open.push(trimmed);
    const joined = open.join(" ");
    if (
      fromOf(joined) !== null ||
      /^import\s*["']/.test(joined) ||
      joined.includes(";") ||
      !/^(?:import|export)\s*(?:type\s*)?\{/.test(joined)
    ) {
      found.push(joined);
      open = null;
    }
  }
  return found;
};

/** The modules a file imports, re-exports, imports dynamically or requires. */
export class Imports {
  /** Every module the text reaches for, in the order they appear. */
  static of(text: string): ImportUse[] {
    const uses: ImportUse[] = [];
    for (const statement of statements(text)) {
      const typeOnly = /^(?:import|export)\s+type\b/.test(statement);
      const specifier =
        fromOf(statement) ??
        (statement.startsWith("import") ? bareOf(statement) : null);
      if (specifier) uses.push({ specifier, typeOnly });
    }
    for (const m of text.matchAll(DYNAMIC))
      uses.push({ specifier: m[1]!, typeOnly: false });
    return uses;
  }

  /** Whether a relative specifier in a file leads outside the workspace folder. */
  static leaves(file: string, specifier: string, folder: string): boolean {
    if (!specifier.startsWith(".")) return false;
    const parts = file.split("/").slice(0, -1);
    for (const part of specifier.split("/")) {
      if (part === "..") parts.pop();
      else if (part !== ".") parts.push(part);
    }
    return !`${parts.join("/")}/`.startsWith(`${folder}/`);
  }

  /** The workspace package a specifier names, such as `@atlas/core` for `@atlas/core/markdown`, or null for a relative path. */
  static packageOf(specifier: string): string | null {
    if (specifier.startsWith(".") || specifier.startsWith("/")) return null;
    const parts = specifier.split("/");
    return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0]!;
  }
}
