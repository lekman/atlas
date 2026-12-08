import { describe, expect, test } from "bun:test";

import { claudeMarkdownImports, linkAction } from "./links";

const home = "/Users/example";

describe("links", () => {
  test("creates where nothing is, keeps the right link, refuses anything else", () => {
    const target = `${home}/.claude/projects`;
    expect(linkAction({ kind: "missing" }, target)).toBe("create");
    expect(linkAction({ kind: "link", target }, target)).toBe("keep");
    expect(linkAction({ kind: "link", target: "/elsewhere" }, target)).toBe(
      "refuse",
    );
    expect(linkAction({ kind: "other" }, target)).toBe("refuse");
  });

  test("links the files CLAUDE.md imports from its own folder only", () => {
    const text = [
      "# Guidelines",
      "@SOUL.md",
      "@./TONE.md and @standards/BIAS.md",
      "@~/Repo/elsewhere/CLAUDE.md",
      "@/absolute/RULES.md",
      "Ask @someone about it",
      "@settings.json",
      "```",
      "@IN-A-CODE-BLOCK.md",
      "```",
    ].join("\n");
    expect(claudeMarkdownImports(text)).toEqual([
      "SOUL.md",
      "TONE.md",
      "standards",
    ]);
  });

  test("a code block ends only at a fence as long as the one that opened it", () => {
    const text = ["````", "```", "@EXAMPLE.md", "````", "@RULES.md"].join("\n");
    expect(claudeMarkdownImports(text)).toEqual(["RULES.md"]);
    expect(
      claudeMarkdownImports(
        ["~~~", "```", "@EXAMPLE.md", "~~~", "@RULES.md"].join("\n"),
      ),
    ).toEqual(["RULES.md"]);
  });
});
