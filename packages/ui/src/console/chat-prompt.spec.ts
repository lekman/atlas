import { describe, expect, it } from "bun:test";

import type { ChatItem } from "./chat-items";
import { ChatPrompt } from "./chat-prompt";

const tool = (id: string, running: boolean): ChatItem => ({
  id,
  at: "2026-10-19T07:42:00Z",
  kind: "tool",
  name: "Bash",
  summary: "Make the yard routes folder",
  input: null,
  output: running ? null : "done",
  running,
  failed: false,
});
const said = (id: string): ChatItem => ({
  id,
  at: "2026-10-19T07:42:00Z",
  kind: "agent",
  text: "Making the folder.",
});

describe("ChatPrompt.place", () => {
  it("puts the form under the last tool call while it runs", () => {
    expect(
      ChatPrompt.place([tool("a", false), said("b"), tool("c", true)], true),
    ).toBe("c");
  });

  it("puts the form under a running edit, as Claude Code asks before an edit too", () => {
    const pending = { ...tool("e", true), kind: "edit" } as unknown as ChatItem;
    expect(ChatPrompt.place([tool("a", false), pending], true)).toBe("e");
  });

  it("puts it at the end when the last call finished or the chat shows none", () => {
    expect(ChatPrompt.place([tool("a", true), tool("c", false)], true)).toBe(
      "",
    );
    expect(ChatPrompt.place([said("b")], true)).toBe("");
    expect(ChatPrompt.place([], true)).toBe("");
  });

  it("places nothing when no permission prompt waits, or before the chat is read", () => {
    expect(ChatPrompt.place([tool("c", true)], false)).toBeNull();
    expect(ChatPrompt.place(null, true)).toBeNull();
  });
});
