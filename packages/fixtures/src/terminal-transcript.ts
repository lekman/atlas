/**
 * An invented Claude transcript, as the dashboard host's `herdr_thread`
 * tool reads it with `detail`: the same session as `sampleTerminalScreen`,
 * where an agent of Kestrel Freight's moves the yard alerts to a new queue.
 * It holds what a chat view has to show: messages both ways, Markdown with
 * a table and code, tool calls with their input and results, one long
 * output, one failed call, thinking, a task notification and a slash
 * command.
 *
 * Every folder, command, queue and figure here is made up. See
 * .claude/rules/client-content.md.
 */

/** One step of the transcript, in the host's shape. */
export interface SampleTranscriptEntry {
  id: string;
  role: string;
  at: string;
  text: string;
  tool?: string;
  toolUseId?: string;
  input?: string;
  isError?: boolean;
}

/** The time of a step, minutes after the session started. */
const at = (minutes: number) =>
  new Date(Date.UTC(2026, 9, 19, 7, 0) + minutes * 60000).toISOString();

/** Something typed, written or thought, in a step of its own. */
const said = (
  id: string,
  role: string,
  minutes: number,
  text: string,
): SampleTranscriptEntry => ({ id, role, at: at(minutes), text });

/** Tool call `n`, with its input as the host writes it: indented JSON. */
const call = (
  n: number,
  minutes: number,
  tool: string,
  text: string,
  input: Record<string, string>,
): SampleTranscriptEntry => ({
  id: `call-${n}`,
  role: "tool",
  at: at(minutes),
  tool,
  text,
  toolUseId: `toolu_0${n}`,
  input: JSON.stringify(input, null, 2),
});

/** The result of tool call `n`. */
const result = (
  n: number,
  minutes: number,
  text: string,
  isError = false,
): SampleTranscriptEntry => ({
  id: `result-${n}`,
  role: "result",
  at: at(minutes),
  text,
  toolUseId: `toolu_0${n}`,
  ...(isError ? { isError } : {}),
});

/** Forty alert lines, the kind of output that is clipped. */
const alertList = Array.from(
  { length: 40 },
  (_, i) =>
    `yard-old  alert-${String(i + 1).padStart(2, "0")}  gate ${(i % 6) + 1}  ok`,
).join("\n");

/** The agent's answer: a heading, a table, code and a link. */
const answer = [
  "## Yard alerts moved",
  "",
  "The five yard alerts now go to **yard-new**. Gate 4 needed a route first:",
  "",
  "| Queue | Before | After |",
  "| --- | ---: | ---: |",
  "| yard-old | 5 | 0 |",
  "| yard-new | 0 | 5 |",
  "",
  "```toml",
  "[gate.4]",
  'queue = "yard-new"',
  "retries = 3",
  "```",
  "",
  "The depot alerts are still on `depot-old`. See the [queue guide](https://example.com/queues).",
  "",
  "Shall I move the depot alerts next?",
].join("\n");

/** The transcript's steps, oldest first. */
export const sampleTranscript: readonly SampleTranscriptEntry[] = [
  said("clear", "user", 0, "<command-name>/clear</command-name>"),
  said("ask", "user", 1, "Move the yard alerts to the new queue"),
  said("think", "thinking", 1, "List the queues first, to see each load."),
  said("plan", "assistant", 1, "I'll list the alert queues first."),
  call(1, 1, "Bash", "List the alert queues", {
    command: "alerts queues --list",
    description: "List the alert queues",
  }),
  result(
    1,
    2,
    "depot-old    3 alerts\ndepot-new    0 alerts\nyard-old     5 alerts\nyard-new     0 alerts",
  ),
  call(2, 2, "Bash", "Show every alert on yard-old", {
    command: "alerts show --queue yard-old --all",
    description: "Show every alert on yard-old",
  }),
  result(2, 3, alertList),
  call(3, 3, "Edit", "/work/depot/alerts/yard.toml", {
    file_path: "/work/depot/alerts/yard.toml",
    old_string: 'queue = "yard-old"',
    new_string: 'queue = "yard-new"',
  }),
  result(3, 4, "The file /work/depot/alerts/yard.toml has been updated."),
  call(4, 4, "Bash", "Check the new queue", {
    command: "alerts check --queue yard-new",
    description: "Check the new queue",
  }),
  result(4, 5, "error: gate 4 has no route on yard-new", true),
  said("answer", "assistant", 6, answer),
  said(
    "notice",
    "user",
    7,
    "<task-notification>\n<task-id>b7</task-id>\n<status>completed</status>\n<summary>Background check of yard-new finished</summary>\n</task-notification>",
  ),
  said("reply", "user", 8, "Yes, the depot next"),
];

/** The session the transcript belongs to, as the host names it. */
export const sampleTranscriptSession = "0a1b2c3d-0000-4000-8000-000000000008";
