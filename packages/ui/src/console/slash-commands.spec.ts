// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { SlashCommands } from "./slash-commands";

const list = [
  { name: "/clear", description: "Clear the conversation", source: "built-in" },
  { name: "/git:commit", description: "Commit the changes", source: "plugin" },
  {
    name: "/compact",
    description: "Summarise to free context",
    source: "built-in",
  },
];

describe("SlashCommands.read", () => {
  it("reads the host's list and drops what is not a command", () => {
    expect(
      SlashCommands.read({
        commands: [list[0], { name: "no-slash", description: "" }, null],
      }),
    ).toEqual([list[0]!]);
    expect(SlashCommands.read("text")).toBeNull();
  });
});

describe("SlashCommands.filter", () => {
  it("puts names that start with the text first, then names and descriptions that hold it", () => {
    expect(SlashCommands.filter(list, "/c").map((c) => c.name)).toEqual([
      "/clear",
      "/compact",
      "/git:commit",
    ]);
    expect(SlashCommands.filter(list, "context").map((c) => c.name)).toEqual([
      "/compact",
    ]);
  });

  it("gives the whole list for nothing typed", () => {
    expect(SlashCommands.filter(list, "/")).toHaveLength(3);
  });
});

describe("SlashCommands.insert", () => {
  it("puts the command at the start of the box", () => {
    expect(SlashCommands.insert("", "/git:commit")).toBe("/git:commit ");
    expect(SlashCommands.insert("the yard fix", "/git:commit")).toBe(
      "/git:commit the yard fix",
    );
  });

  it("replaces a command already there", () => {
    expect(SlashCommands.insert("/cle the rest", "/clear")).toBe(
      "/clear the rest",
    );
  });
});

describe("SlashCommands.has", () => {
  it("knows a command with or without arguments", () => {
    expect(SlashCommands.has(list, "/git:commit")).toBe(true);
    expect(SlashCommands.has(list, "/git:commit now ")).toBe(true);
    expect(SlashCommands.has(list, "/wrap:session")).toBe(false);
  });
});
