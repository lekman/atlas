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

const FIRST = /^<([a-z][\w-]*)(?:\s[^>]*)?>/;
const PAIR = /<([a-z][\w-]*)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g;
const INTERRUPTED = /^\[Request interrupted by user[^\]]*\]$/;

/** The text inside one tag, or null. */
const inner = (text: string, tag: string): string | null => {
  const found = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`).exec(
    text,
  );
  return found ? found[1]!.trim() : null;
};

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
    const tag = FIRST.exec(text)?.[1];
    if (!tag || text.replace(PAIR, "").trim()) return null;
    const base = KNOWN[tag] ?? words(tag);
    if (tag === "task-notification") {
      const what = inner(text, "summary") ?? inner(text, "status");
      return {
        label: what ? `${base} · ${what}` : base,
        text: ChatNotices.plain(inner(text, tag) ?? ""),
      };
    }
    if (tag === "command-name" || tag === "command-message") {
      const name = inner(text, "command-name") ?? inner(text, tag) ?? "";
      const args = inner(text, "command-args") ?? "";
      return { label: `${base} · ${`${name} ${args}`.trim()}`, text: "" };
    }
    if (tag === "bash-input")
      return { label: `${base} · ${inner(text, tag) ?? ""}`, text: "" };
    return { label: base, text: ChatNotices.plain(text) };
  }

  /** Tagged text as plain lines: "<status>done</status>" reads "status: done", and other tags go. */
  static plain(text: string): string {
    return text
      .replace(PAIR, (_, tag: string, value: string) =>
        value.includes("<") ? value : `${tag}: ${value.trim()}`,
      )
      .replace(/<\/?[a-z][\w-]*(?:\s[^>]*)?>/g, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
}
