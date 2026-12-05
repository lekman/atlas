import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe, settle } from "./tests/probe";
import { useTerminalSend } from "./useTerminalSend";

describe("useTerminalSend", () => {
  it("sends one trimmed line to the terminal through the host, and says it went", async () => {
    const { runtime, fake } = fakeRuntime({
      "host:dashboard/herdr_send": () => ({
        structuredContent: { sent: true },
      }),
    });
    let heard = 0;
    probe(() => useTerminalSend(runtime, () => heard++)).send(
      "server/t8",
      "  Yes, the depot next  ",
    );
    await settle();
    expect(fake.calls.map((c) => [c.tool, c.args])).toEqual([
      ["herdr_send", { address: "server/t8", text: "Yes, the depot next" }],
    ]);
    expect(heard).toBe(1);
  });

  it("sends nothing for an empty line", async () => {
    const { runtime, fake } = fakeRuntime();
    probe(() => useTerminalSend(runtime)).send("server/t8", "   ");
    await settle();
    expect(fake.calls).toEqual([]);
  });
});
