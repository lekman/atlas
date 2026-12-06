/**
 * Invented TodoWrite calls, as the dashboard host's `herdr_thread` tool
 * reads them with `detail`, in the same Kestrel Freight session as
 * `sampleFileCalls`: the agent's todo list while it moves the depot
 * alerts, planned, under way and nearly done. Each call holds the whole
 * list as it stands, as Claude Code writes it.
 *
 * Every task here is made up. See .claude/rules/client-content.md.
 */
import type { SampleTranscriptEntry } from "./terminal-transcript";

/** Where an item stands, in Claude Code's words. */
type Status = "pending" | "in_progress" | "completed";

/** TodoWrite call `n`, written `minutes` after the session started, and its result a minute later. */
const list = (
  n: number,
  minutes: number,
  items: Array<[string, Status]>,
): SampleTranscriptEntry[] => {
  const at = (m: number) => new Date(Date.UTC(2026, 9, 19, 8, m)).toISOString();
  const todos = items.map(([content, status]) => ({
    content,
    status,
    activeForm: `${content}…`,
  }));
  return [
    {
      id: `call-todo-${n}`,
      role: "tool",
      at: at(minutes),
      tool: "TodoWrite",
      text: "",
      toolUseId: `toolu_todo-${n}`,
      input: JSON.stringify({ todos }, null, 2),
    },
    {
      id: `result-todo-${n}`,
      role: "result",
      at: at(minutes + 1),
      text: "Todos have been modified successfully.",
      toolUseId: `toolu_todo-${n}`,
    },
  ];
};

/** The agent's todo list at three points in the move, oldest first. */
export const sampleTodoCalls: readonly SampleTranscriptEntry[] = [
  ...list(1, 0, [
    ["List the depot alert routes", "in_progress"],
    ["Move every route to depot-new", "pending"],
    ["Check the new queue", "pending"],
  ]),
  ...list(2, 2, [
    ["List the depot alert routes", "completed"],
    ["Move every route to depot-new", "in_progress"],
    ["Check the new queue", "pending"],
  ]),
  ...list(3, 5, [
    ["List the depot alert routes", "completed"],
    ["Move every route to depot-new", "completed"],
    ["Check the new queue", "in_progress"],
    ["Tell the depot desk", "pending"],
  ]),
];
