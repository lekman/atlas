import { describe, expect, test } from "bun:test";

import { createDashboardHost } from "./dashboard-host";

/** A connector over a fake server that answers from `answer`, counting how often it starts. */
const fakeServer = (
  answer: (tool: string) => { isError?: unknown; content?: unknown },
) => {
  const counts = { starts: 0, closes: 0 };
  const connect = async () => {
    counts.starts += 1;
    return {
      callTool: async (tool: string) => answer(tool),
      close: async () => {
        counts.closes += 1;
      },
      onClose: () => undefined,
    };
  };
  return { counts, connect };
};

describe("createDashboardHost", () => {
  test("starts the server once and returns each result", async () => {
    const server = fakeServer(() => ({ content: [] }));
    const host = createDashboardHost(server.connect);
    expect(await host.call("herdr_screen", { address: "t3" })).toEqual({
      ok: true,
      result: { content: [] },
    });
    await host.call("herdr_send", { address: "t3", text: "go" });
    expect(server.counts.starts).toBe(1);
    await host.close();
    expect(server.counts.closes).toBe(1);
  });

  test("passes a tool's own error on in its words", async () => {
    const server = fakeServer(() => ({
      isError: true,
      content: [
        { type: "text", text: "Herdr isn't installed on this computer" },
      ],
    }));
    const host = createDashboardHost(server.connect);
    expect(await host.call("herdr_screen", { address: "t3" })).toEqual({
      ok: false,
      code: "tool_error",
      message: "Herdr isn't installed on this computer",
    });
  });

  test("drops a server whose call fails, and starts it again next time", async () => {
    const server = fakeServer(() => {
      throw new Error("gone");
    });
    const host = createDashboardHost(server.connect);
    expect(await host.call("worklist", {})).toMatchObject({
      ok: false,
      code: "server_unavailable",
    });
    await host.call("worklist", {});
    expect(server.counts.starts).toBe(2);
  });
});
