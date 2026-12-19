// biome-ignore-all lint/nursery/noFloatingPromises: baseline in architecture.json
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
        // biome-ignore lint/style/useThrowOnlyError: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts), and this fake copies it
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

  it("does not call a tool error that came back as text a success", async () => {
    const { runtime } = fakeRuntime({
      "host:dashboard/herdr_send": () => ({
        content: [{ type: "text", text: "t3 waits on a prompt" }],
        isError: true,
      }),
    });
    expect(await probe(() => useTerminalSend(runtime)).send("t3", "Go")).toBe(
      false,
    );
  });

  it("says a send the host ran out of time on may have gone", async () => {
    const { runtime } = fakeRuntime({
      "host:dashboard/herdr_send": () => ({
        structuredContent: {
          address: "t3",
          sent: null,
          unsure: true,
          reason: "hc send took longer than 15 seconds",
        },
      }),
    });
    expect(await probe(() => useTerminalSend(runtime)).send("t3", "Go")).toBe(
      false,
    );
  });

  it("keeps the message when Herdr held it behind someone's typing", async () => {
    const { runtime } = fakeRuntime({
      "host:dashboard/herdr_send": () => ({
        structuredContent: {
          address: "t3",
          sent: false,
          held: true,
          reason: "someone is typing in that terminal",
        },
      }),
    });
    expect(await probe(() => useTerminalSend(runtime)).send("t3", "Go")).toBe(
      false,
    );
  });

  it("keeps line breaks, so a message of several lines goes as one", async () => {
    const { runtime, fake } = fakeRuntime({
      "host:dashboard/herdr_send": () => ({
        structuredContent: { sent: true },
      }),
    });
    await probe(() => useTerminalSend(runtime)).send("t3", "first\nsecond\n");
    expect(fake.calls[0]?.args).toEqual({
      address: "t3",
      text: "first\nsecond",
    });
  });
});
