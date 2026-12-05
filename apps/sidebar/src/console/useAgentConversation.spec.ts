import { describe, expect, it } from "bun:test";

import { agent, blocked } from "./tests/agents";
import { fakeRuntime, probe } from "./tests/probe";
import { useAgentConversation } from "./useAgentConversation";

describe("useAgentConversation", () => {
  it("reads nothing for an agent in Herdr, whose Terminal view shows the conversation", () => {
    const { runtime, fake } = fakeRuntime();
    const inHerdr = agent("ops-desk", { herdr: [blocked] });
    const talk = probe(() =>
      useAgentConversation(runtime, inHerdr, inHerdr.id),
    );
    expect(talk.inHerdr).toBe(true);
    expect(talk.feed).toEqual([]);
    expect(talk.feedNote).toBeNull();
    expect(fake.calls).toEqual([]);
  });

  it("reads the messages for any other agent, null until they come", () => {
    const { runtime } = fakeRuntime();
    const plain = agent("field");
    const talk = probe(() => useAgentConversation(runtime, plain, plain.id));
    expect(talk.inHerdr).toBe(false);
    expect(talk.feed).toBeNull();
    expect(talk.feedNote).toBeNull();
  });
});
