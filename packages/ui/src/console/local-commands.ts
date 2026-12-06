import { TagText } from "./tag-text";

/** One part of a local slash command in the chat: the command the person ran, or what it printed. */
export type LocalCommandStep =
  | {
      kind: "command";
      /** The command with its slash, such as "/context". */
      name: string;
      /** What was typed after it; empty for none. */
      args: string;
    }
  | {
      kind: "output";
      /** What it printed, with terminal colour codes taken out. */
      text: string;
      /** stderr for an error, stdout otherwise. */
      stream: "stdout" | "stderr";
      /** Whether it reads as Markdown: a heading or a table, as /context prints. */
      markdown: boolean;
    };

/** The tags Claude Code wraps around a local command and its output, in the user's turn. */
const LOCAL_TAGS = [
  "command-name",
  "command-message",
  "command-args",
  "local-command-stdout",
  "local-command-stderr",
  "local-command-caveat",
];

/** A terminal colour or cursor code, which a command's output can carry. */
const ESCAPE = new RegExp(
  `${String.fromCharCode(27)}\\[[0-9;?]*[ -/]*[@-~]`,
  "g",
);

/** A Markdown heading, or the rule under a table's header. */
const MARKDOWN = [
  /^#{1,6} \S/m,
  // Spaces and tabs only, never a newline, so no line is scanned more than once.
  /^[ \t]*\|(?:[ \t]*:?-{3,}:?[ \t]*\|)+[ \t]*$/m,
];

/** What is between a tag's first opening and its last closing, as written, so text in it that looks like a tag stays. */
function between(text: string, tag: string): string | null {
  const open = `<${tag}>`;
  const start = text.indexOf(open);
  const end = text.lastIndexOf(`</${tag}>`);
  return start < 0 || end < start + open.length
    ? null
    : text.slice(start + open.length, end);
}

/**
 * The local slash commands in the user's turn. Claude Code runs some
 * commands itself, such as /context and /model, and writes the command
 * and what it printed into the transcript as tagged steps of the user's
 * turn. The command shows as a chip on the person's side and its output
 * as a block under it; the caveat Claude Code adds for the model is left
 * out, since it says nothing to the reader.
 */
export class LocalCommands {
  /** The steps a user step holds, or null when it is no local command. A caveat alone holds none. */
  static of(raw: string): LocalCommandStep[] | null {
    const text = raw.trim();
    const first = TagText.tokens(text.slice(0, 200))[0];
    if (first?.kind !== "open" || !LOCAL_TAGS.includes(first.name)) return null;
    const steps: LocalCommandStep[] = [];
    const name = between(text, "command-name")?.trim();
    const message = between(text, "command-message")?.trim();
    const called = name || (message ? `/${message.split(/\s/)[0]}` : "");
    if (called)
      steps.push({
        kind: "command",
        name: called.startsWith("/") ? called : `/${called}`,
        args: between(text, "command-args")?.trim() ?? "",
      });
    for (const stream of ["stdout", "stderr"] as const) {
      const printed = between(text, `local-command-${stream}`);
      const clean = printed?.replace(ESCAPE, "").trimEnd().replace(/^\n+/, "");
      if (clean)
        steps.push({
          kind: "output",
          text: clean,
          stream,
          markdown: MARKDOWN.some((m) => m.test(clean)),
        });
    }
    return steps;
  }
}
