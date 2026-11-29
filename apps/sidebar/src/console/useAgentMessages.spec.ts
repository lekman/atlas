import { describe, expect, it } from "bun:test";

import { agent } from "./tests/agents";
import { fakeRuntime, probe, settle } from "./tests/probe";
import { useAgentMessages } from "./useAgentMessages";

describe("useAgentMessages", () => {
  it("sends a message or a nudge to the agent's client through the host", async () => {
    const { runtime, fake } = fakeRuntime({
      "host:dashboard/agent_message": () => ({
        structuredContent: { sent: true },
      }),
    });
    const messages = probe(() => useAgentMessages(runtime));
    expect(messages.pending).toBeNull();
    expect(messages.result).toBeNull();
    messages.tell(agent("ops-desk"), { nudge: true });
    messages.tell(agent("ops-desk"), { text: "Start with the depot" });
    await settle();
    expect(fake.calls.map((c) => c.args)).toEqual([
      { to: "Ops Desk", clientId: "kestrel-co", nudge: true },
      { to: "Ops Desk", clientId: "kestrel-co", text: "Start with the depot" },
    ]);
  });

  it("sends nothing to an agent without a client", async () => {
    const { runtime, fake } = fakeRuntime();
    probe(() => useAgentMessages(runtime)).tell(
      agent("loner", { clientId: null }),
      { nudge: true },
    );
    await settle();
    expect(fake.calls).toEqual([]);
  });
});
