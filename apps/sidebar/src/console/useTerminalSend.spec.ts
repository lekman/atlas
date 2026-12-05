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
    expect(
      await probe(() => useTerminalSend(runtime)).send("server/t8", "   "),
    ).toBe(false);
    expect(fake.calls).toEqual([]);
  });

  it("resolves true when the line went and false when the host refused it", async () => {
    const went = fakeRuntime({
      "host:dashboard/herdr_send": () => ({
        structuredContent: { sent: true },
      }),
    });
    expect(
      await probe(() => useTerminalSend(went.runtime)).send("server/t8", "Go"),
    ).toBe(true);
    const refused = fakeRuntime({
      "host:dashboard/herdr_send": () => {
        throw { code: "tool_error", message: "The agent's turn is not over" };
      },
    });
    expect(
      await probe(() => useTerminalSend(refused.runtime)).send(
        "server/t8",
        "Go",
      ),
    ).toBe(false);
  });
});
