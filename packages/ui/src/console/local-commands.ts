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

/** One tag's envelope in the text: what is inside it, and where the whole envelope starts and ends. */
interface Envelope {
  inner: string;
  from: number;
  to: number;
}

/**
 * A tag's envelope, from its first opening to its last closing, as
 * written, so text inside it that looks like a tag stays. A tag that is
 * never closed, as when the host cut a long output short, runs to the
 * end of the text, so what is left of the output still shows.
 */
function envelope(text: string, tag: string): Envelope | null {
  const open = `<${tag}>`;
  const close = `</${tag}>`;
  const from = text.indexOf(open);
  if (from < 0) return null;
  const start = from + open.length;
  const end = text.lastIndexOf(close);
  return end < start
    ? { inner: text.slice(start), from, to: text.length }
    : { inner: text.slice(start, end), from, to: end + close.length };
}

/** Whether the text holds anything but space outside these envelopes. */
function textOutside(text: string, envelopes: readonly Envelope[]): boolean {
  let at = 0;
  for (const e of [...envelopes].sort((a, b) => a.from - b.from)) {
    if (e.from > at && text.slice(at, e.from).trim()) return true;
    at = Math.max(at, e.to);
  }
  return text.slice(at).trim() !== "";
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
  /**
   * The steps a user step holds, or null when it is no local command. A
   * caveat alone holds none. A step with words of the person's outside
   * the tags is null too, so the chat shows it as their message and
   * nothing they wrote is lost.
   */
  static of(raw: string): LocalCommandStep[] | null {
    const text = raw.trim();
    const first = TagText.tokens(text.slice(0, 200))[0];
    if (first?.kind !== "open" || !LOCAL_TAGS.includes(first.name)) return null;
    const found = new Map<string, Envelope>();
    for (const tag of LOCAL_TAGS) {
      const e = envelope(text, tag);
      if (e) found.set(tag, e);
    }
    if (textOutside(text, [...found.values()])) return null;
    const inner = (tag: string) => found.get(tag)?.inner.trim();
    const steps: LocalCommandStep[] = [];
    const message = inner("command-message");
    const called =
      inner("command-name") || (message ? `/${message.split(/\s/)[0]}` : "");
    if (called)
      steps.push({
        kind: "command",
        name: called.startsWith("/") ? called : `/${called}`,
        args: inner("command-args") ?? "",
      });
    for (const stream of ["stdout", "stderr"] as const) {
      const printed = found.get(`local-command-${stream}`)?.inner;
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
