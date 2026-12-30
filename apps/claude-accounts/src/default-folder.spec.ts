import { describe, expect, test } from "bun:test";

import { DefaultFolder } from "./default-folder";

const HOME = "/home/someone";

describe("DefaultFolder", () => {
  test("the default folder reads ~/.claude.json and runs claude without CLAUDE_CONFIG_DIR", () => {
    const folder = `${HOME}/.claude`;
    expect(DefaultFolder.is(`${folder}/`, HOME)).toBe(true);
    expect(DefaultFolder.file(folder, HOME)).toBe(`${HOME}/.claude.json`);
    expect(
      DefaultFolder.environment(folder, HOME, {
        PATH: "/bin",
        CLAUDE_CONFIG_DIR: "/elsewhere",
      }),
    ).toEqual({ PATH: "/bin" });
  });

  test("another folder reads its own .claude.json and runs claude with CLAUDE_CONFIG_DIR set to it", () => {
    const folder = `${HOME}/.claude-ultra-a`;
    expect(DefaultFolder.is(folder, HOME)).toBe(false);
    expect(DefaultFolder.file(folder, HOME)).toBe(`${folder}/.claude.json`);
    expect(DefaultFolder.environment(folder, HOME, { PATH: "/bin" })).toEqual({
      PATH: "/bin",
      CLAUDE_CONFIG_DIR: folder,
    });
  });
});
