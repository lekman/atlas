import { describe, expect, it, spyOn } from "bun:test";

import { Shortcuts } from "@atlas/ui/console";

import { ShortcutChoices } from "./shortcut-choices";

describe("ShortcutChoices.of", () => {
  it("uses the default list when the config names no shortcuts", () => {
    expect(ShortcutChoices.of({})).toBe(Shortcuts.DEFAULT);
  });

  it("reads the config's list, trimmed", () => {
    expect(
      ShortcutChoices.of({
        shortcuts: [{ label: " Depot check ", command: "/depot-check " }],
      }),
    ).toEqual([{ label: "Depot check", command: "/depot-check" }]);
  });

  it("keeps an empty list, which hides the panel", () => {
    expect(ShortcutChoices.of({ shortcuts: [] })).toEqual([]);
  });

  it("falls back to the default list, and says so, for a list that is not one", () => {
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    for (const shortcuts of [
      "commit",
      [{ label: "Commit" }],
      [{ label: "Commit", command: "git commit" }],
      [{ label: "", command: "/git:commit" }],
    ])
      expect(ShortcutChoices.of({ shortcuts })).toBe(Shortcuts.DEFAULT);
    expect(warn).toHaveBeenCalledTimes(4);
    warn.mockRestore();
  });
});
