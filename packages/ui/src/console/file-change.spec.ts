import { describe, expect, it } from "bun:test";

import { FileChange } from "./file-change";

const texts = { old_string: "a\nb\n", new_string: "a\nc\n" };

describe("FileChange.read", () => {
  it("reads a change as diff rows and counts, not cut", () => {
    expect(FileChange.read(texts, "")).toMatchObject({
      counts: { added: 1, removed: 1 },
      everyMatch: false,
      cut: false,
    });
  });

  it("is cut when the host names its old or its new text", () => {
    expect(FileChange.read(texts, "", ["/old_string"])?.cut).toBe(true);
    expect(FileChange.read(texts, "", ["/new_string"])?.cut).toBe(true);
  });

  it("reads only its own pointers in a MultiEdit", () => {
    const cut = ["/edits/1/new_string"];
    expect(FileChange.read(texts, "/edits/0", cut)?.cut).toBe(false);
    expect(FileChange.read(texts, "/edits/1", cut)?.cut).toBe(true);
    expect(FileChange.read(texts, "", cut)?.cut).toBe(false);
  });

  it("is null without both texts", () => {
    expect(FileChange.read({ old_string: "a" }, "")).toBeNull();
    expect(FileChange.read(null, "")).toBeNull();
    expect(FileChange.read("a", "")).toBeNull();
  });
});
