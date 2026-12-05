import { describe, expect, it } from "bun:test";

import { sampleSlashCommands } from "./slash-commands";

describe("sampleSlashCommands", () => {
  it("lists each command once, with its slash, in name order", () => {
    const names = sampleSlashCommands.map((c) => c.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names.every((n) => n.startsWith("/"))).toBe(true);
    expect([...names].sort()).toEqual(names);
  });

  it("leaves out one shortcut's command, for the unavailable shortcut", () => {
    expect(
      sampleSlashCommands.some((c) => c.name === "/commander:restart"),
    ).toBe(false);
  });
});
