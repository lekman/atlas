import { describe, expect, it } from "bun:test";

import { agent, blocked } from "./tests/agents";
import { fakeRuntime, probe } from "./tests/probe";
import { useAgentConversation } from "./useAgentConversation";

describe("useAgentConversation", () => {
  it("reads the terminal's conversation for an agent in Herdr, and no messages", () => {
    const { runtime } = fakeRuntime();
    const inHerdr = agent("ops-desk", { herdr: [blocked] });
    const talk = probe(() =>
      useAgentConversation(runtime, inHerdr, inHerdr.id),
    );
    expect(talk.inHerdr).toBe(true);
    expect(talk.feed).toEqual([]);
    expect(talk.thread).toBeNull();
    expect(talk.threadNote).toBeNull();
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
