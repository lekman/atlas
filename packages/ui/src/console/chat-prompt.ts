import type { ChatItem } from "./chat-items";

/** The kinds of chat line that are a tool call a permission prompt can hold up. */
const CALLS = new Set<ChatItem["kind"]>(["tool", "edit", "write", "todo"]);

/**
 * Where the chat shows a permission prompt's answer form. Claude Code
 * asks before a tool call runs, so the prompt belongs to the last tool
 * call while it still runs: a folded tool line, an edit, a written file
 * or a todo list. When the transcript does not show that call
 * yet, or the last call has finished, the form goes at the end of the
 * chat, so a prompt that waits is never hidden.
 */
export class ChatPrompt {
  /**
   * The id of the tool call the form goes under, "" for the end of the
   * chat, or null when no permission prompt waits.
   */
  static place(
    items: readonly ChatItem[] | null,
    permission: boolean,
  ): string | null {
    if (!permission || !items) return null;
    const last = [...items].reverse().find((i) => CALLS.has(i.kind));
    return last && "running" in last && last.running ? last.id : "";
  }
}
