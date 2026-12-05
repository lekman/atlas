import { describe, expect, it } from "bun:test";

import { Shortcuts } from "./shortcuts";

const commands = [
  { name: "/git:commit", description: "Commit", source: "plugin" },
  { name: "/planner:next", description: "Next", source: "plugin" },
];

describe("Shortcuts.states", () => {
  it("marks a shortcut whose command the terminal lacks, and keeps it in the list", () => {
    const states = Shortcuts.states(Shortcuts.DEFAULT.slice(0, 3), commands);
    expect(states.map((s) => s.unavailable)).toEqual([
      null,
      null,
      "/planner:today isn't installed for this agent.",
    ]);
  });

  it("keeps every shortcut usable before the host's list comes", () => {
    expect(
      Shortcuts.states(Shortcuts.DEFAULT, null).every((s) => !s.unavailable),
    ).toBe(true);
  });
});

describe("Shortcuts.DEFAULT", () => {
  it("lists the eight ai-toolkit skills with plain labels", () => {
    expect(Shortcuts.DEFAULT).toHaveLength(8);
    expect(Shortcuts.DEFAULT[0]).toEqual({
      label: "Commit",
      command: "/git:commit",
    });
  });
});

describe("Shortcuts.draft", () => {
  it("puts the command and one space in the box", () => {
    expect(Shortcuts.draft({ label: "Commit", command: "/git:commit" })).toBe(
      "/git:commit ",
    );
  });
});
