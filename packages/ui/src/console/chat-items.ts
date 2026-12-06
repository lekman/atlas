import { ChatNotices } from "./chat-notices";
import type { TranscriptEntry } from "./transcript";

/** What every line of the chat has: an id that holds from read to read, and when it was written. */
interface Line {
  id: string;
  at: string;
}

/** One line of the chat, made from one or two steps of the transcript. */
export type ChatItem =
  | (Line & { kind: "you" | "agent"; text: string })
  | (Line & { kind: "thinking"; text: string })
  | (Line & { kind: "notice"; label: string; text: string })
  | (Line & {
      kind: "tool";
      /** The tool's name, such as "Bash". */
      name: string;
      /** What the call does, in one line, such as "Run the tests". */
      summary: string;
      /** Its input as indented JSON, or null when the host sent none. */
      input: string | null;
      /** Its result, or null while it runs or when the host sent none. */
      output: string | null;
      /** Whether it still runs: no result yet, and nothing the agent or the person wrote after it. */
      running: boolean;
      /** Whether its result is an error. */
      failed: boolean;
    });

/** How a long tool output is cut: its first lines, and how many more there are. */
export interface ClippedText {
  shown: string;
  hidden: number;
}

/**
 * The chat drawn from a transcript. What the person typed and what the
 * agent wrote become messages; each tool call becomes one line that holds
 * its input and its result; thinking and the notices Claude Code writes
 * into the user's turn fold away. A result whose call fell outside the
 * read is left out, because it has nothing to belong to.
 */
export class ChatItems {
  /** How many lines of a tool's output show before "Show all". */
  static readonly CLIP_LINES = 12;

  /**
   * The chat for the steps, oldest first. `folder` is the terminal's
   * working folder, which is taken off the front of a path in a tool's
   * summary.
   */
  static from(
    entries: readonly TranscriptEntry[],
    folder: string | null = null,
  ): ChatItem[] {
    const results = new Map<string, TranscriptEntry>();
    for (const e of entries)
      if (e.role === "result" && e.toolUseId) results.set(e.toolUseId, e);
    const seen = new Map<string, number>();
    const idOf = (e: TranscriptEntry) => {
      if (e.id) return e.id;
      // An older host gives no id: the time, the role and how many came before.
      const base = `${e.at}:${e.role}`;
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      return `${base}:${n}`;
    };
    const items: ChatItem[] = [];
    // A call with no result after the last message ran out of view, or on an older host that sends no results.
    const lastSaid = entries.findLastIndex(
      (e) => e.role === "assistant" || e.role === "user",
    );
    for (const [i, e] of entries.entries()) {
      const line = { id: idOf(e), at: e.at };
      if (e.role === "result") continue;
      if (e.role === "tool") {
        const result = e.toolUseId ? results.get(e.toolUseId) : undefined;
        items.push({
          ...line,
          kind: "tool",
          name: e.tool || "Tool",
          summary: ChatItems.inFolder(e.text, folder),
          input: e.input ?? null,
          output: result ? result.text : null,
          running: !result && i > lastSaid,
          failed: result?.isError === true,
        });
      } else if (!e.text.trim()) continue;
      else if (e.role === "thinking")
        items.push({ ...line, kind: "thinking", text: e.text });
      else if (e.role === "summary")
        items.push({ ...line, kind: "notice", label: "Recap", text: e.text });
      else if (e.role === "user") {
        const notice = ChatNotices.of(e.text);
        items.push(
          notice
            ? { ...line, kind: "notice", ...notice }
            : { ...line, kind: "you", text: e.text },
        );
      } else items.push({ ...line, kind: "agent", text: e.text });
    }
    return items;
  }

  /** A tool call in one line, as its button reads: "Bash · Run the tests". */
  static toolLine(item: { name: string; summary: string }): string {
    return item.summary ? `${item.name} · ${item.summary}` : item.name;
  }

  /** A path inside the folder, written from the folder: "/work/depot/a.ts" in /work/depot is "a.ts". */
  static inFolder(text: string, folder: string | null): string {
    if (!folder) return text;
    const root = folder.endsWith("/") ? folder : `${folder}/`;
    return text.startsWith(root) ? text.slice(root.length) : text;
  }

  /** The first `lines` lines of a long text, and how many lines were left out. */
  static clip(text: string, lines = ChatItems.CLIP_LINES): ClippedText {
    const all = text.split("\n");
    return all.length <= lines
      ? { shown: text, hidden: 0 }
      : { shown: all.slice(0, lines).join("\n"), hidden: all.length - lines };
  }
}
