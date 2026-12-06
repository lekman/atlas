import type { ChatItem } from "./chat-items";

/**
 * Where the chat shows a permission prompt's answer form. Claude Code
 * asks before a tool call runs, so the prompt belongs to the last tool
 * call while it still runs. When the transcript does not show that call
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
    const last = [...items].reverse().find((i) => i.kind === "tool");
    return last?.kind === "tool" && last.running ? last.id : "";
  }
}
