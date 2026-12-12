import { describe, expect, test } from "bun:test";
import { MarkdownScan } from "./markdown-scan";
import { Fast } from "./tests/fast";

// The answers below are what Python's re gave for the same text; a random
// comparison of 65,000 inputs against Python 3.9 found no difference.
describe("MarkdownScan.links", () => {
  test("finds each link left to right, as finditer did", () => {
    const links = MarkdownScan.links("[a](b) [[c]](d) [](e) [f]() [g](h)");
    expect(links.map((link) => [link.label, link.target])).toEqual([
      ["a", "b"],
      ["g", "h"],
    ]);
    expect(MarkdownScan.links("[[x](y)")).toEqual([
      { start: 0, end: 7, label: "[x", target: "y" },
    ]);
    expect(MarkdownScan.links("[a](b")).toEqual([]);
  });

  test("takes one pass over brackets that never close", () => {
    expect(
      Fast.run(() => MarkdownScan.links(`[${Fast.repeat("[\\")}`)),
    ).toEqual([]);
    expect(
      Fast.run(() => MarkdownScan.links(`[\\](${Fast.repeat("[(](")}`)),
    ).toEqual([]);
  });
});

describe("MarkdownScan.heading4", () => {
  test("reads a client heading, stars and spaces around it", () => {
    expect(MarkdownScan.heading4("#### **Halcyon Labs** ")).toBe(
      "Halcyon Labs",
    );
    expect(MarkdownScan.heading4("####　Kestrel")).toBe("Kestrel");
    expect(MarkdownScan.heading4("####Kestrel")).toBeNull();
    expect(MarkdownScan.heading4("### Kestrel")).toBeNull();
  });

  test("gives back a star or a space when nothing else is left, as the pattern did", () => {
    expect(MarkdownScan.heading4("#### ***")).toBe("*");
    expect(MarkdownScan.heading4("####   ")).toBe(" ");
    expect(MarkdownScan.heading4("#### ")).toBeNull();
  });

  test("takes one pass over long runs of stars and spaces", () => {
    expect(
      Fast.run(() => MarkdownScan.heading4(`#### ${Fast.repeat("*")}x`)),
    ).toBe("x");
    expect(
      Fast.run(() => MarkdownScan.heading4(`#### a${Fast.repeat("  ")}b`)),
    ).toBe(`a${Fast.repeat("  ")}b`);
  });
});

describe("MarkdownScan.jsonBlock", () => {
  test("reads the first ```json block", () => {
    expect(
      MarkdownScan.jsonBlock('note\n```json\n{"a": 1}\n```\n```json\n{}\n```'),
    ).toBe('{"a": 1}');
    expect(MarkdownScan.jsonBlock("```json {}\n```")).toBeNull();
    expect(MarkdownScan.jsonBlock("```json\n{}")).toBeNull();
  });

  test("backs off to the line break before a fence that follows at once, as the pattern did", () => {
    expect(MarkdownScan.jsonBlock("```json\n \n```")).toBe(" ");
    expect(MarkdownScan.jsonBlock("```json\n```")).toBeNull();
  });

  test("takes one pass over a long run of blank lines", () => {
    expect(
      Fast.run(() =>
        MarkdownScan.jsonBlock(`\`\`\`json\n${Fast.repeat("\n ")}`),
      ),
    ).toBeNull();
    const many = Fast.repeat("```json\n", 20_000);
    expect(Fast.run(() => MarkdownScan.jsonBlock(many))).toBe("```json");
  });
});
