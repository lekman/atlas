// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { ImportUse } from "./types";

const DYNAMIC = /\b(?:import|require)\(\s*["']([^"']+)["']\s*\)/g;

/** The quoted text a statement ends with, and what comes before it; null when it ends otherwise. */
const trailing = (
  statement: string,
): { specifier: string; before: string } | null => {
  let text = statement.trimEnd();
  if (text.endsWith(";")) text = text.slice(0, -1).trimEnd();
  // Import attributes, such as `with { type: "json" }`, come after the module.
  const attributes = Math.max(
    text.lastIndexOf(" with {"),
    text.lastIndexOf(" assert {"),
  );
  if (attributes > 0 && text.endsWith("}"))
    text = text.slice(0, attributes).trimEnd();
  const quote = text.at(-1);
  if (quote !== '"' && quote !== "'") return null;
  const start = text.lastIndexOf(quote, text.length - 2);
  if (start < 0) return null;
  return {
    specifier: text.slice(start + 1, -1),
    before: text.slice(0, start).trimEnd(),
  };
};

/** The module after the `from` keyword that ends a statement, never a `from` inside the quoted path. */
const fromOf = (statement: string): string | null => {
  const end = trailing(statement);
  if (!end?.before.endsWith("from")) return null;
  const ahead = end.before.at(-5);
  return ahead === undefined || /[\s}*]/.test(ahead) ? end.specifier : null;
};

/** A bare `import "x"`: the module right after the keyword. */
const bareOf = (statement: string): string | null => {
  const end = trailing(statement);
  return end?.before === "import" ? end.specifier : null;
};

/** An export that declares something here (a const, a class, a function), which names no module. */
const declares = (statement: string): boolean =>
  /^export\b/.test(statement) && !/^export\s+(?:type\s+)?[{*]/.test(statement);

/** Each import or export statement, joined across the lines it spans, up to 60. */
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
      declares(joined) ||
      trailing(joined) ||
      joined.includes(";") ||
      open.length >= 60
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
      if (part === "..") {
        if (!parts.length) return true;
        parts.pop();
      } else if (part !== ".") parts.push(part);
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
