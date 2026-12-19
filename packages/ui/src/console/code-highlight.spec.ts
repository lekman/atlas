// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { CodeHighlight, type CodeNode } from "./code-highlight";

/** The text of a tree, all of it, in order. */
const text = (nodes: readonly CodeNode[]): string =>
  nodes.map((n) => n.value ?? text(n.children ?? [])).join("");

describe("CodeHighlight", () => {
  it("reads the language from a code block's class", () => {
    expect(CodeHighlight.language(["language-TS"])).toBe("ts");
    expect(CodeHighlight.language("hljs language-toml")).toBe("toml");
    expect(CodeHighlight.language(undefined)).toBeNull();
  });

  it("knows the common languages by their short names", () => {
    for (const name of ["ts", "tsx", "js", "sh", "py", "yml", "json", "toml"])
      expect(CodeHighlight.knows(name)).toBe(true);
    expect(CodeHighlight.knows("cobol")).toBe(false);
    expect(CodeHighlight.knows(null)).toBe(false);
  });

  it("colours code and keeps every character of it", () => {
    const code = 'const queue = "yard-new"; // moved';
    const tree = CodeHighlight.tree(code, "ts")!;
    expect(text(tree)).toBe(code);
    const keyword = tree.find((n) => n.type === "element");
    expect(CodeHighlight.classes(keyword!)).toBe("hljs-keyword");
  });

  it("leaves code in a language it does not know alone", () => {
    expect(CodeHighlight.tree("PERFORM X", "cobol")).toBeNull();
    expect(CodeHighlight.tree("plain", null)).toBeNull();
  });

  it("keeps markup in code as text", () => {
    const tree = CodeHighlight.tree("<script>alert(1)</script>", "html")!;
    expect(text(tree)).toBe("<script>alert(1)</script>");
  });
});
