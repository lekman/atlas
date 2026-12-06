import { describe, expect, it } from "bun:test";

import { TagText } from "./tag-text";

const read = (text: string) => TagText.tree(TagText.tokens(text));

describe("TagText.tokens", () => {
  it("reads opening and closing tags, with attributes, and the text between", () => {
    expect(TagText.tokens('a<x id="1">b</x>')).toEqual([
      { kind: "text", text: "a" },
      { kind: "open", name: "x" },
      { kind: "text", text: "b" },
      { kind: "close", name: "x" },
    ]);
  });

  it("keeps a < that starts no tag as text", () => {
    expect(TagText.tokens("1 < 2 and <3 and < b")).toEqual([
      { kind: "text", text: "1 < 2 and <3 and < b" },
    ]);
  });

  it("reads a long run of unclosed tags in time with its length", () => {
    for (const run of ["<a ".repeat(50_000), "<a>a".repeat(50_000)]) {
      const started = performance.now();
      TagText.tree(TagText.tokens(run));
      expect(performance.now() - started).toBeLessThan(500);
    }
  });
});

describe("TagText.tree", () => {
  it("nests elements and says which closed", () => {
    const root = read("<a><b>x</b></a><c>");
    expect(TagText.onlyTags(root)).toBe(false);
    expect(TagText.onlyTags(read("<a><b>x</b></a>\n<c>y</c>"))).toBe(true);
    expect(TagText.find(root, "b")?.closed).toBe(true);
  });

  it("keeps tags past 32 levels as text, so a deep run is read without running out of stack", () => {
    const deep = `${"<a>".repeat(10_000)}x${"</a>".repeat(10_000)}`;
    expect(TagText.words(read(deep))).toContain("x");
  });

  it("drops a closing tag that matches nothing open", () => {
    expect(TagText.plain(read("x</b>y"))).toBe("xy");
  });
});

describe("TagText.plain", () => {
  it("writes an element of text alone as tag: text, and drops other tags", () => {
    expect(
      TagText.plain(read("<n>\n<id>b7</id>\n<status> done </status>\n</n>")),
    ).toBe("\nid: b7\nstatus: done\n");
  });

  it("leaves a tag that never closed out, and keeps its text", () => {
    expect(TagText.plain(read("Use <b>bold"))).toBe("Use bold");
  });
});

describe("TagText.words", () => {
  it("gives an element's text without its tags", () => {
    const node = TagText.find(read("<s>a <i>b</i> c</s>"), "s");
    expect(node && TagText.words(node)).toBe("a b c");
  });
});
