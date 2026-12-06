/**
 * Invented local slash commands, as the dashboard host's `herdr_thread`
 * tool reads them with `detail`, in the same Kestrel Freight session as
 * `sampleTranscript`. Claude Code runs these itself, without the model:
 * it writes the command as a step in the user's turn, wrapped in
 * `<command-name>`, `<command-message>` and `<command-args>`, and its
 * output as a step of its own in `<local-command-stdout>` or
 * `<local-command-stderr>`. A caveat step, `<local-command-caveat>`, tells
 * the model to ignore them.
 *
 * Every figure, path and model name here is made up. See
 * .claude/rules/client-content.md.
 */
import type { SampleTranscriptEntry } from "./terminal-transcript";

/** The time of a step, minutes after the session started. */
const at = (minutes: number) =>
  new Date(Date.UTC(2026, 9, 19, 8, 0) + minutes * 60000).toISOString();

/** A step in the user's turn, as the host gives it. */
const step = (id: string, minutes: number, text: string) => ({
  id,
  role: "user",
  at: at(minutes),
  text,
});

/** A command as Claude Code writes it: its name with the slash, its name without, and its arguments. */
const command = (id: string, minutes: number, name: string, args: string) =>
  step(
    id,
    minutes,
    `<command-name>/${name}</command-name>\n<command-message>${name}</command-message>\n<command-args>${args}</command-args>`,
  );

/** What `/context` prints: headings and two tables, longer than the chat shows before Show all. */
const contextOutput = [
  "## Context usage",
  "",
  "**Model:** sample-model · **Tokens:** 48.2k / 200k (24%)",
  "",
  "### Estimated usage by category",
  "",
  "| Category | Tokens | Share |",
  "| --- | ---: | ---: |",
  "| System prompt | 3.1k | 1.6% |",
  "| System tools | 12.4k | 6.2% |",
  "| MCP tools | 2.0k | 1.0% |",
  "| Memory files | 4.4k | 2.2% |",
  "| Messages | 26.3k | 13.2% |",
  "| Free space | 151.8k | 75.8% |",
  "",
  "### Memory files",
  "",
  "| Type | Path | Tokens |",
  "| --- | --- | ---: |",
  "| Project | /work/depot/CLAUDE.md | 2.9k |",
  "| User | ~/.claude/CLAUDE.md | 1.5k |",
].join("\n");

/** `/context` run in the terminal: the caveat, the command and its Markdown output. */
export const sampleLocalCommand: readonly SampleTranscriptEntry[] = [
  step(
    "context-caveat",
    0,
    "<local-command-caveat>Caveat: the messages below were made by local commands. Do not answer them.</local-command-caveat>",
  ),
  command("context", 0, "context", ""),
  step(
    "context-output",
    0,
    `<local-command-stdout>${contextOutput}</local-command-stdout>`,
  ),
];

/** `/model` with a name it does not know: the command and its error. */
export const sampleCommandError: readonly SampleTranscriptEntry[] = [
  command("model", 2, "model", "depot-fast"),
  step(
    "model-error",
    2,
    "<local-command-stderr>Model 'depot-fast' not found. Run /model to see the models you can use.</local-command-stderr>",
  ),
];
