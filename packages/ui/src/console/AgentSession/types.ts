// biome-ignore-all lint/suspicious/noConfusingVoidType: baseline in architecture.json
import type { SlashCommand } from "../slash-commands";
import type { Turn } from "../turn-stats";

/**
 * How the last message went, in words. `wait` is a message Herdr held
 * because someone is typing in the terminal: nothing went, the text stays,
 * and the line offers Retry.
 */
export interface SendResult {
  text: string;
  tone: "ok" | "bad" | "wait";
}

/** What the box under a terminal sends, and how the last send went. */
export interface SessionInputProps {
  /** The agent's name, for the box's label. */
  agentName: string;
  /**
   * Called with a message and its attached files, to send to the terminal.
   * It may resolve false when the message did not go; the text and files then stay.
   */
  onSend(text: string, files: File[]): Promise<boolean> | void;
  /** A message is on its way, from this box or another: Send waits, and the text stays. */
  pending?: boolean;
  /** What happened to the last message, in words. */
  result?: SendResult | null;
  /** The agent's latest turn, for the status line. */
  turn?: Turn | null;
  /** Whether the agent is working, so the turn's time counts up. */
  working?: boolean;
  /** The terminal's slash commands, or null until they are read. */
  commands?: readonly SlashCommand[] | null;
  /** Why the commands could not be read, in words. */
  commandsNote?: string | null;
  /** Called as the slash menu opens, so the caller reads the commands once. */
  onCommands?(): void;
  /** Text to put in the box, such as a shortcut's command; a new `key` puts it again. */
  draft?: { text: string; key: number } | null;
}
