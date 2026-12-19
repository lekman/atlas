// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { ChatNotices } from "./chat-notices";
import type { TranscriptEntry } from "./transcript";

/** The agent's latest turn, as the transcript shows it. */
export interface Turn {
  /** When the turn started: the last step in the user's turn, ISO 8601. */
  startedAt: string;
  /** The turn's last step so far, ISO 8601. */
  lastAt: string;
  /** Output tokens in the turn so far. */
  tokens: number;
}

const ms = (at: string) => {
  const t = Date.parse(at);
  return Number.isNaN(t) ? null : t;
};

/**
 * The status line under the send box, as Claude Code's own status shows
 * it: "15m 11s · ↓ 266.5k tokens". A turn starts at the last thing the
 * person did (a message, a slash command or a shell line; a task
 * notification or a reminder starts none), and runs
 * to the transcript's last step. Its tokens are the sum, over each reply
 * in the turn, of `usage.output_tokens`. Claude Code writes each block of
 * a reply as a record of its own carrying the reply's usage, so each
 * reply (`messageId`) counts once, at the largest figure any of its
 * records gave.
 */
export class TurnStats {
  /** The latest turn, or null before there is one. */
  static last(entries: readonly TranscriptEntry[]): Turn | null {
    let start = -1;
    for (let i = entries.length - 1; i >= 0; i--)
      if (
        entries[i]!.role === "user" &&
        ChatNotices.startsTurn(entries[i]!.text)
      ) {
        start = i;
        break;
      }
    if (start < 0) return null;
    const turn = entries.slice(start);
    const replies = new Map<string, number>();
    for (const e of turn)
      if (e.messageId && typeof e.outputTokens === "number")
        replies.set(
          e.messageId,
          Math.max(replies.get(e.messageId) ?? 0, e.outputTokens),
        );
    let tokens = 0;
    for (const n of replies.values()) tokens += n;
    return {
      startedAt: turn[0]!.at,
      lastAt: turn[turn.length - 1]!.at,
      tokens,
    };
  }

  /**
   * The status line. While the agent works, the time since its turn
   * started, at `now` (milliseconds); idle, how long its last turn took.
   * Empty when there is no turn to speak of, as when the agent is idle
   * and nothing came after the last message to it.
   */
  static words(turn: Turn | null, working: boolean, now: number): string {
    if (!turn || (!working && turn.lastAt === turn.startedAt)) return "";
    const start = ms(turn.startedAt);
    const end = working ? now : ms(turn.lastAt);
    if (start === null || end === null) return "";
    const time = TurnStats.duration(Math.max(0, end - start) / 1000);
    return turn.tokens > 0
      ? `${time} · ↓ ${TurnStats.count(turn.tokens)} tokens`
      : time;
  }

  /** Seconds as Claude Code writes them: "42s", "15m 11s", "1h 03m". */
  static duration(seconds: number): string {
    const s = Math.floor(seconds);
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m ${s % 60}s`;
    return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
  }

  /** A token count in a few figures: "950", "12.4k", "266.5k", "1.2M". */
  static count(n: number): string {
    if (n < 1000) return String(n);
    if (n < 1_000_000) return `${(n / 1000).toFixed(1)}k`;
    return `${(n / 1_000_000).toFixed(1)}M`;
  }
}
