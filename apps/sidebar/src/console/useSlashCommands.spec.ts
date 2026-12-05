import { beforeEach, describe, expect, it } from "bun:test";

import { fakeRuntime, probe, settle } from "./tests/probe";
import { forgetSlashCommands, useSlashCommands } from "./useSlashCommands";

const list = {
  commands: [
    {
      name: "/git:commit",
      description: "Commit the changes",
      source: "plugin",
    },
  ],
};

describe("useSlashCommands", () => {
  beforeEach(forgetSlashCommands);

  it("reads nothing until asked, then reads the terminal's list once for the page", async () => {
    const { runtime, fake } = fakeRuntime({
      "host:dashboard/herdr_commands": () => ({ structuredContent: list }),
    });
    const first = probe(() => useSlashCommands(runtime, "server/t8"));
    expect(first.commands).toBeNull();
    expect(fake.calls).toEqual([]);
    first.load();
    first.load();
    await settle();
    expect(fake.calls).toEqual([
      {
        server: "host:dashboard",
        tool: "herdr_commands",
        args: { address: "server/t8" },
      },
    ]);
    const later = probe(() => useSlashCommands(runtime, "server/t8"));
    expect(later.commands).toEqual(list.commands);
    later.load();
    await settle();
    expect(fake.calls).toHaveLength(1);
  });

  it("keeps the reason when the list could not be read", async () => {
    const { runtime } = fakeRuntime({
      "host:dashboard/herdr_commands": () => {
        throw new Error("server/t8 isn't running Claude Code");
      },
    });
    probe(() => useSlashCommands(runtime, "server/t8")).load();
    await settle();
    await settle();
    const read = probe(() => useSlashCommands(runtime, "server/t8"));
    expect(read.commands).toBeNull();
    expect(read.note).toMatch(/isn't running Claude Code/);
  });

  it("reads nothing for an agent with no terminal", () => {
    const { runtime, fake } = fakeRuntime();
    probe(() => useSlashCommands(runtime, null)).load();
    expect(fake.calls).toEqual([]);
  });
});
