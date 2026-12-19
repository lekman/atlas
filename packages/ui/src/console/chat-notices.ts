// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { TagText } from "./tag-text";

/** A step in the user's turn that was not written by the person: a short label, and the rest to fold away. */
export interface ChatNotice {
  /** One short line, such as "Task notification · Tests finished". */
  label: string;
  /** What it said, as plain text; empty when the label says it all. */
  text: string;
}

/** Tags Claude Code wraps around what it adds to the user's turn, with the words a notice starts with. */
const KNOWN: Readonly<Record<string, string>> = {
  "task-notification": "Task notification",
  "command-name": "Command",
  "command-message": "Command",
  "local-command-stdout": "Command output",
  "local-command-stderr": "Command output",
  "bash-input": "Shell",
  "bash-stdout": "Shell output",
  "bash-stderr": "Shell output",
  "system-reminder": "System note",
  "user-prompt-submit-hook": "Hook",
};

/** The tags of what the person did in Claude Code, which start a turn of the agent's. */
const TURN_TAGS = ["command-name", "command-message", "bash-input"];

const INTERRUPTED = /^\[Request interrupted by user[^\]]*\]$/;

/** Blank lines run together, as in a short note. */
const tidy = (text: string) => text.replace(/\n{3,}/g, "\n\n").trim();

/** "user-prompt-submit-hook" as "User prompt submit hook". */
const words = (tag: string) =>
  tag[0]!.toUpperCase() + tag.slice(1).replace(/-/g, " ");

/**
 * Which steps in the user's turn are notices, and how each reads. Claude
 * Code writes slash commands, their output, shell lines, background task
 * notifications and reminders into the user's turn, wrapped in tags. In a
 * chat they would read as the person speaking, so they show small and
 * folded, under a label made from their tag.
 */
export class ChatNotices {
  /** The notice a step is, or null when the person wrote it. */
  static of(raw: string): ChatNotice | null {
    const text = raw.trim();
    if (INTERRUPTED.test(text)) return { label: "Interrupted", text: "" };
    // Only tags, one after another, with nothing written between them.
    const tokens = TagText.tokens(text);
    const first = tokens[0];
    if (first?.kind !== "open") return null;
    const root = TagText.tree(tokens);
    if (!TagText.onlyTags(root)) return null;
    const tag = first.name;
    const inner = (name: string) => {
      const node = TagText.find(root, name);
      return node ? TagText.words(node).trim() : null;
    };
    const base = Object.hasOwn(KNOWN, tag) ? KNOWN[tag]! : words(tag);
    if (tag === "task-notification") {
      const what = inner("summary") ?? inner("status");
      // Each notice's own lines, so a step holding two keeps both.
      const text = root.parts
        .map((p) =>
          typeof p === "string"
            ? p
            : TagText.plain(
                p.tag === tag ? p : { ...p, tag: null, parts: [p] },
              ),
        )
        .join("");
      return { label: what ? `${base} · ${what}` : base, text: tidy(text) };
    }
    if (tag === "command-name" || tag === "command-message") {
      const name = inner("command-name") ?? inner(tag) ?? "";
      const args = inner("command-args") ?? "";
      return { label: `${base} · ${`${name} ${args}`.trim()}`, text: "" };
    }
    if (tag === "bash-input")
      return { label: `${base} · ${inner(tag) ?? ""}`, text: "" };
    return { label: base, text: ChatNotices.plain(text) };
  }

  /**
   * Whether a step in the user's turn starts a turn of the agent's: what
   * the person wrote, a slash command or a shell line does; a task
   * notification, a reminder or a command's output does not.
   */
  static startsTurn(text: string): boolean {
    const tag = TagText.tokens(text.trim())[0];
    const notice = ChatNotices.of(text);
    return (
      notice === null || (tag?.kind === "open" && TURN_TAGS.includes(tag.name))
    );
  }

  /** Tagged text as plain lines: "<status>done</status>" reads "status: done", and other tags go. */
  static plain(text: string): string {
    return tidy(TagText.plain(TagText.tree(TagText.tokens(text))));
  }
}
