// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json

import { Baseline } from "./baseline";
import { Paths } from "./paths";
import { type Finding, LINE_CAP } from "./types";

const DEFAULT_EXPORT = /^export\s+default\b/;
const EXPORTED =
  /^export\s+(?:declare\s+)?(?:default\s+)?(?:async\s+)?(?:abstract\s+)?(?:function\*?|class|const|let|var|interface|type|enum)\s+([A-Za-z_$][\w$]*)/;

/**
 * The rules one file can show by itself: it stays small, a spec sits beside
 * its logic and stories beside its view, and everything it exports says what
 * it is for.
 */
export class FileRules {
  /**
   * Every finding for one file. `exists` answers whether a file is present
   * beside it, so the rules never touch the disk themselves.
   */
  static check(
    path: string,
    text: string,
    exists: (path: string) => boolean,
  ): Finding[] {
    if (!Paths.isCode(path)) return [];
    return [
      ...FileRules.lineCap(path, text),
      ...FileRules.companion(path, exists),
      ...FileRules.documented(path, text),
    ];
  }

  /** A logic or view file has fewer lines than the cap, not counting its baseline lines. */
  static lineCap(path: string, text: string): Finding[] {
    const lines = Baseline.strip(text).replace(/\n$/, "").split("\n").length;
    return lines < LINE_CAP
      ? []
      : [
          {
            path,
            rule: "line-cap",
            message: `has ${lines} lines; keep it under ${LINE_CAP} by moving one purpose into its own file.`,
          },
        ];
  }

  /** A spec beside each logic file, stories beside each view. */
  static companion(path: string, exists: (path: string) => boolean): Finding[] {
    if (Paths.isWiring(path)) return [];
    if (Paths.isLogic(path) && !exists(Paths.specFor(path)))
      return [
        {
          path,
          rule: "spec-beside-logic",
          message: `has no ${Paths.specFor(path).split("/").pop()} beside it.`,
        },
      ];
    if (Paths.isView(path) && !exists(Paths.storiesFor(path)))
      return [
        {
          path,
          rule: "stories-beside-view",
          message: `has no ${Paths.storiesFor(path).split("/").pop()} beside it.`,
        },
      ];
    return [];
  }

  /** Every exported declaration has a `/** … *\/` comment right above it. */
  static documented(path: string, text: string): Finding[] {
    const lines = text.split("\n");
    const found: Finding[] = [];
    lines.forEach((line, i) => {
      const name =
        EXPORTED.exec(line)?.[1] ??
        (DEFAULT_EXPORT.test(line) ? "its default" : undefined);
      if (!name) return;
      let above = i - 1;
      while (above >= 0 && /^\s*@/.test(lines[above]!)) above--;
      if (!lines[above]?.trimEnd().endsWith("*/"))
        found.push({
          path,
          rule: "exports-documented",
          message: `exports ${name} without a /** … */ comment saying what it is for.`,
        });
    });
    return found;
  }
}
