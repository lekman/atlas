import { describe, expect, it } from "bun:test";

import { ChatNotices } from "./chat-notices";

describe("ChatNotices.of", () => {
  it("leaves what the person wrote alone", () => {
    expect(ChatNotices.of("Move the yard alerts")).toBeNull();
    expect(ChatNotices.of("Use <b> for bold, as before")).toBeNull();
  });

  it("labels a task notification with its summary", () => {
    const notice = ChatNotices.of(
      "<task-notification>\n<task-id>b7</task-id>\n<status>completed</status>\n<summary>Check finished</summary>\n</task-notification>",
    );
    expect(notice?.label).toBe("Task notification · Check finished");
    expect(notice?.text).toBe(
      "task-id: b7\nstatus: completed\nsummary: Check finished",
    );
  });

  it("labels a slash command with its name and arguments", () => {
    expect(
      ChatNotices.of(
        "<command-name>/model</command-name>\n<command-message>model</command-message>\n<command-args>fable</command-args>",
      ),
    ).toEqual({ label: "Command · /model fable", text: "" });
  });

  it("folds a command's output and a shell line", () => {
    expect(
      ChatNotices.of(
        "<local-command-stdout>Set model to fable</local-command-stdout>",
      ),
    ).toEqual({
      label: "Command output",
      text: "local-command-stdout: Set model to fable",
    });
    expect(ChatNotices.of("<bash-input>ls</bash-input>")).toEqual({
      label: "Shell · ls",
      text: "",
    });
  });

  it("says when the person interrupted a turn", () => {
    expect(
      ChatNotices.of("[Request interrupted by user for tool use]"),
    ).toEqual({ label: "Interrupted", text: "" });
  });

  it("keeps every notice a step holds", () => {
    expect(
      ChatNotices.of(
        "<task-notification><summary>first</summary></task-notification>\n<task-notification><summary>second</summary></task-notification>",
      ),
    ).toEqual({
      label: "Task notification · first",
      text: "summary: first\nsummary: second",
    });
  });

  it("names a tag that is also an object's property in words", () => {
    expect(ChatNotices.of("<constructor>kept</constructor>")?.label).toBe(
      "Constructor",
    );
  });

  it("knows which steps start a turn", () => {
    expect(ChatNotices.startsTurn("Move the alerts")).toBe(true);
    expect(ChatNotices.startsTurn("<command-name>/clear</command-name>")).toBe(
      true,
    );
    expect(
      ChatNotices.startsTurn("<task-notification>done</task-notification>"),
    ).toBe(false);
    expect(ChatNotices.startsTurn("[Request interrupted by user]")).toBe(false);
  });

  it("names an unknown tag in words", () => {
    expect(ChatNotices.of("<memory-note>kept</memory-note>")?.label).toBe(
      "Memory note",
    );
  });
});
