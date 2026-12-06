/**
 * Invented Edit, MultiEdit and Write calls, as the dashboard host's
 * `herdr_thread` tool reads them with `detail`, in the same Kestrel
 * Freight session as `sampleTranscript`: the agent moves the depot alerts
 * to their new queue. One edit fails because its text is not in the
 * file, as Claude Code reports it.
 *
 * Every folder, file, queue and figure here is made up. See
 * .claude/rules/client-content.md.
 */
import type { SampleTranscriptEntry } from "./terminal-transcript";

/** The time of a step, minutes after the session started. */
const at = (minutes: number) =>
  new Date(Date.UTC(2026, 9, 19, 8, 0) + minutes * 60000).toISOString();

/** A call and its result, with the input as the host writes it: indented JSON. */
const call = (
  id: string,
  minutes: number,
  tool: string,
  text: string,
  input: Record<string, unknown>,
  result: string,
  isError = false,
): SampleTranscriptEntry[] => [
  {
    id: `call-${id}`,
    role: "tool",
    at: at(minutes),
    tool,
    text,
    toolUseId: `toolu_${id}`,
    input: JSON.stringify(input, null, 2),
  },
  {
    id: `result-${id}`,
    role: "result",
    at: at(minutes + 1),
    text: result,
    toolUseId: `toolu_${id}`,
    ...(isError ? { isError } : {}),
  },
];

/** The depot's alert routes before the move: one block per gate. */
const routesBefore = [
  "[gate.1]",
  'queue = "depot-old"',
  "retries = 3",
  "",
  "[gate.2]",
  'queue = "depot-old"',
  "retries = 3",
  "",
  "[gate.3]",
  'queue = "depot-old"',
  "retries = 5",
].join("\n");

/** Forty-two lines of a new route file, longer than the chat shows before Show all. */
const newRoutes = [
  "# Depot alert routes, one block per gate.",
  "# Written by the move from depot-old to depot-new.",
  "",
  ...Array.from({ length: 6 }, (_, i) => [
    `[gate.${i + 1}]`,
    'queue = "depot-new"',
    `retries = ${i < 3 ? 3 : 5}`,
    `quiet_hours = "22:00-06:00"`,
    `owner = "depot-desk"`,
    "",
  ]).flat(),
  "[fallback]",
  'queue = "yard-new"',
  "retries = 1",
].join("\n");

/** The edits of the move, each with its result, oldest first. */
export const sampleFileCalls: readonly SampleTranscriptEntry[] = [
  ...call(
    "edit",
    1,
    "Edit",
    "/work/depot/alerts/depot.toml",
    {
      file_path: "/work/depot/alerts/depot.toml",
      old_string: routesBefore,
      new_string: routesBefore.replace(/depot-old/g, "depot-new"),
      replace_all: false,
    },
    "The file /work/depot/alerts/depot.toml has been updated.",
  ),
  ...call(
    "multi",
    2,
    "MultiEdit",
    "/work/depot/alerts/README.md",
    {
      file_path: "/work/depot/alerts/README.md",
      edits: [
        {
          old_string: "Depot alerts go to `depot-old`.",
          new_string: "Depot alerts go to `depot-new`.",
        },
        {
          old_string: "depot-old",
          new_string: "depot-new",
          replace_all: true,
        },
      ],
    },
    "Applied 2 edits to /work/depot/alerts/README.md.",
  ),
  ...call(
    "missed",
    3,
    "Edit",
    "/work/depot/alerts/gates.toml",
    {
      file_path: "/work/depot/alerts/gates.toml",
      old_string: 'queue = "depot-old"\nretries = 4',
      new_string: 'queue = "depot-new"\nretries = 4',
    },
    '<tool_use_error>String to replace not found in file.\nString: queue = "depot-old"\nretries = 4</tool_use_error>',
    true,
  ),
  ...call(
    "write",
    4,
    "Write",
    "/work/depot/alerts/routes.toml",
    { file_path: "/work/depot/alerts/routes.toml", content: newRoutes },
    "File created successfully at: /work/depot/alerts/routes.toml",
  ),
];
