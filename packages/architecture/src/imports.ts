import type { ImportUse } from "./types";

const STATIC =
  /^\s*(import|export)\s+(type\s+)?[^"'`;]*?\bfrom\s+["']([^"']+)["']/gm;
const BARE = /^\s*import\s+["']([^"']+)["']/gm;
const DYNAMIC = /\b(?:import|require)\(\s*["']([^"']+)["']\s*\)/g;

/** The modules a file imports, re-exports, imports dynamically or requires. */
export class Imports {
  /** Every module the text reaches for, in the order they appear. */
  static of(text: string): ImportUse[] {
    const uses: ImportUse[] = [];
    for (const m of text.matchAll(STATIC))
      uses.push({ specifier: m[3]!, typeOnly: Boolean(m[2]) });
    for (const m of text.matchAll(BARE))
      uses.push({ specifier: m[1]!, typeOnly: false });
    for (const m of text.matchAll(DYNAMIC))
      uses.push({ specifier: m[1]!, typeOnly: false });
    return uses;
  }

  /** The workspace package a specifier names, such as `@atlas/core` for `@atlas/core/markdown`, or null for a relative path. */
  static packageOf(specifier: string): string | null {
    if (specifier.startsWith(".") || specifier.startsWith("/")) return null;
    const parts = specifier.split("/");
    return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0]!;
  }
}
