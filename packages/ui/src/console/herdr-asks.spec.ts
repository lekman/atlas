import { describe, expect, it } from "bun:test";
import { herdrAsks, lastParagraph } from "./herdr-asks";

describe("herdrAsks", () => {
  it("reads a To do list through the rule in core", () => {
    expect(herdrAsks("Done.\n\n**To do**\n1. Merge it.")).toEqual({
      kind: "do",
      title: "To do",
      items: ["Merge it."],
    });
    expect(herdrAsks("Done.")).toBeNull();
  });

  it("gives the last paragraph in one line", () => {
    expect(lastParagraph("One.\n\nTwo\nlines.")).toBe("Two lines.");
  });
});
