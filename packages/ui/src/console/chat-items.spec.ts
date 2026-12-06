import { sampleTranscript } from "@atlas/fixtures";
import { describe, expect, it } from "bun:test";

import { ChatItems } from "./chat-items";

const at = "2026-10-19T07:00:00.000Z";

describe("ChatItems.from", () => {
  it("tells the person's messages from the agent's", () => {
    const items = ChatItems.from([
      { id: "u", role: "user", at, text: "Move the alerts" },
      { id: "a", role: "assistant", at, text: "Moving them now." },
    ]);
    expect(items.map((i) => i.kind)).toEqual(["you", "agent"]);
  });

  it("puts each tool's result with its call, and drops the result's own step", () => {
    const items = ChatItems.from([
      {
        id: "c",
        role: "tool",
        at,
        tool: "Bash",
        text: "Run the tests",
        toolUseId: "t1",
        input: '{"command": "bun test"}',
      },
      {
        id: "r",
        role: "result",
        at,
        toolUseId: "t1",
        text: "1 fail",
        isError: true,
      },
    ]);
    expect(items).toEqual([
      {
        id: "c",
        at,
        kind: "tool",
        name: "Bash",
        summary: "Run the tests",
        input: '{"command": "bun test"}',
        output: "1 fail",
        failed: true,
        running: false,
      },
    ]);
  });

  it("shows a call still running, or from an older host, without output", () => {
    const [item] = ChatItems.from([
      { role: "tool", at, tool: "Read", text: "notes.md" },
    ]);
    expect(item).toMatchObject({
      kind: "tool",
      input: null,
      output: null,
      running: true,
    });
  });

  it("says a call with no result is done once the agent wrote after it", () => {
    const [call] = ChatItems.from([
      { role: "tool", at, tool: "Read", text: "notes.md" },
      { role: "assistant", at, text: "Read it." },
    ]);
    expect(call).toMatchObject({ kind: "tool", output: null, running: false });
  });

  it("drops a result whose call it never read", () => {
    expect(
      ChatItems.from([
        { id: "r", role: "result", at, toolUseId: "gone", text: "ok" },
      ]),
    ).toEqual([]);
  });

  it("folds thinking, recaps and notices away from the person's messages", () => {
    const items = ChatItems.from([
      { id: "t", role: "thinking", at, text: "Check first." },
      { id: "s", role: "summary", at, text: "Tests pass." },
      {
        id: "n",
        role: "user",
        at,
        text: "<command-name>/clear</command-name>",
      },
    ]);
    expect(items.map((i) => i.kind)).toEqual(["thinking", "notice", "notice"]);
    expect(items[2]).toMatchObject({ label: "Command · /clear" });
  });

  it("writes a path in the terminal's folder from the folder", () => {
    const [item] = ChatItems.from(
      [
        {
          role: "tool",
          at,
          tool: "Edit",
          text: "/work/depot/alerts/yard.toml",
        },
      ],
      "/work/depot",
    );
    expect(item).toMatchObject({ summary: "alerts/yard.toml" });
  });

  it("gives an older host's steps ids that hold as more arrive", () => {
    const first = ChatItems.from([{ role: "assistant", at, text: "One" }]);
    const later = ChatItems.from([
      { role: "assistant", at, text: "One" },
      { role: "assistant", at, text: "Two" },
    ]);
    expect(later[0]?.id).toBe(first[0]!.id);
    expect(later[1]?.id).not.toBe(first[0]!.id);
  });

  it("maps the sample session into a chat with every call answered", () => {
    const items = ChatItems.from(sampleTranscript, "/work/depot");
    const tools = items.filter((i) => i.kind === "tool");
    expect(tools).toHaveLength(4);
    expect(tools.every((t) => t.output !== null)).toBe(true);
    expect(items.filter((i) => i.kind === "you")).toHaveLength(2);
  });
});

describe("ChatItems.toolLine", () => {
  it("reads as the tool and what it does", () => {
    expect(ChatItems.toolLine({ name: "Bash", summary: "Run the tests" })).toBe(
      "Bash · Run the tests",
    );
    expect(ChatItems.toolLine({ name: "TodoWrite", summary: "" })).toBe(
      "TodoWrite",
    );
  });
});

describe("ChatItems.clip", () => {
  it("keeps a short text whole", () => {
    expect(ChatItems.clip("a\nb", 3)).toEqual({ shown: "a\nb", hidden: 0 });
  });

  it("cuts a long text to its first lines and counts the rest", () => {
    expect(ChatItems.clip("1\n2\n3\n4\n5", 2)).toEqual({
      shown: "1\n2",
      hidden: 3,
    });
  });
});
