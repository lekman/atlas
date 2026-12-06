import { describe, expect, test } from "bun:test";

import { sampleCommandError, sampleLocalCommand } from "./terminal-commands";

describe("the sample local commands", () => {
  test("write each step in the user's turn", () => {
    for (const s of [...sampleLocalCommand, ...sampleCommandError])
      expect(s.role).toBe("user");
  });

  test("give the command its name with the slash, and its output a step of its own", () => {
    const texts = sampleLocalCommand.map((s) => s.text);
    expect(texts[1]).toContain("<command-name>/context</command-name>");
    expect(texts[2]).toStartWith("<local-command-stdout>## Context usage");
    expect(texts[2]).toContain("| --- | ---: | ---: |");
  });

  test("put the error of a command in its stderr", () => {
    expect(sampleCommandError[1]?.text).toStartWith("<local-command-stderr>");
  });

  test("give every step an id of its own", () => {
    const ids = [...sampleLocalCommand, ...sampleCommandError].map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
