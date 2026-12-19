// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json

import { describe, expect, it } from "bun:test";
import {
  sampleFileCalls,
  samplePendingQuestion,
  sampleTodoCalls,
} from "@atlas/fixtures";

import { ChatCalls } from "./chat-calls";

const at = "2026-10-19T07:30:00.000Z";
const call = samplePendingQuestion.find((s) => s.role === "tool")!;
const result = (text: string, isError = false) => ({
  role: "result",
  at,
  text,
  toolUseId: call.toolUseId!,
  isError,
});

describe("ChatCalls.of", () => {
  it("makes an AskUserQuestion call a question that waits while it runs", () => {
    const line = ChatCalls.of(call, undefined, true, null);
    expect(line).toMatchObject({
      kind: "question",
      state: "waiting",
      answers: [null],
      output: null,
    });
    expect(line.kind === "question" && line.questions[0]?.header).toBe(
      "Depot queue",
    );
  });

  it("answers it from the result, and says when no result was read", () => {
    const answered = ChatCalls.of(
      call,
      result(
        'Your questions have been answered: "Which queue should the depot alerts move to? **depot-new** is empty today."="yard-new". You can now continue.',
      ),
      false,
      null,
    );
    expect(answered).toMatchObject({
      state: "answered",
      answers: ["yard-new"],
    });
    expect(ChatCalls.of(call, undefined, false, null)).toMatchObject({
      state: "unread",
    });
  });

  it("says a question with an error for a result was declined", () => {
    expect(
      ChatCalls.of(
        call,
        result("The user doesn't want to proceed.", true),
        false,
        null,
      ),
    ).toMatchObject({ state: "declined", answers: [null] });
  });

  it("keeps a question call whose input was cut short as a tool line", () => {
    const cut = { ...call, input: call.input!.slice(0, 100) };
    expect(ChatCalls.of(cut, undefined, true, null)).toMatchObject({
      kind: "tool",
      name: "AskUserQuestion",
      running: true,
    });
  });
});

describe("ChatCalls.of, for edits and todo lists", () => {
  const edit = sampleFileCalls.find((s) => s.tool === "Edit")!;
  const todo = sampleTodoCalls.find((s) => s.role === "tool")!;

  it("makes an Edit a diff, running while nothing came after it", () => {
    expect(ChatCalls.of(edit, undefined, true, "/work/depot")).toMatchObject({
      kind: "edit",
      path: "alerts/depot.toml",
      running: true,
      output: null,
    });
  });

  it("makes a TodoWrite a list, not yet the newest", () => {
    const line = ChatCalls.of(todo, undefined, false, null);
    expect(line).toMatchObject({ kind: "todo", latest: false });
    expect(line.kind === "todo" && line.todos).toHaveLength(3);
  });

  it("draws an edit or a list the host cut at a line break, and says it was cut", () => {
    const cutEdit = { ...edit, inputCut: ["/new_string"] };
    const line = ChatCalls.of(cutEdit, undefined, false, null);
    expect(line.kind === "edit" && line.changes[0]?.cut).toBe(true);
    const cutTodo = { ...todo, inputCut: ["/todos"] };
    expect(ChatCalls.of(cutTodo, undefined, false, null)).toMatchObject({
      kind: "todo",
      cut: true,
    });
    expect(ChatCalls.of(todo, undefined, false, null)).toMatchObject({
      cut: false,
    });
  });

  it("reads an inputCut that is not a list as nothing cut", () => {
    const odd = { ...edit, inputCut: "/new_string" as unknown as string[] };
    const line = ChatCalls.of(odd, undefined, false, null);
    expect(line.kind === "edit" && line.changes[0]?.cut).toBe(false);
  });

  it("keeps an edit or a list whose input is no longer JSON as a tool line", () => {
    for (const call of [edit, todo]) {
      const cut = { ...call, input: `${call.input!.slice(0, 60)}\n…\n}` };
      expect(ChatCalls.of(cut, undefined, false, null).kind).toBe("tool");
    }
  });
});

describe("ChatCalls.inFolder", () => {
  it("writes a path in the folder from the folder", () => {
    expect(ChatCalls.inFolder("/work/depot/a.ts", "/work/depot")).toBe("a.ts");
    expect(ChatCalls.inFolder("/work/other/a.ts", "/work/depot/")).toBe(
      "/work/other/a.ts",
    );
    expect(ChatCalls.inFolder("a.ts", null)).toBe("a.ts");
  });
});
