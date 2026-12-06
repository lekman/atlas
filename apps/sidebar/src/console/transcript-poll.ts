import type { RuntimeError } from "@atlas/runtime";
import {
  type SessionChat,
  Transcript,
  type TranscriptBook,
} from "@atlas/ui/console";

import { ScreenPoll, type ScreenResult } from "./screen-poll";

/** What the chat holds between reads: the transcript so far, and how the last read went. */
export interface ChatRead {
  book: TranscriptBook | null;
  state: SessionChat["state"];
  reason?: string | null;
}

/** One read's answer, with the cursor it was asked from, so it can be merged. */
export interface ThreadAnswer {
  value: unknown;
  after: number | undefined;
}

/** What the dashboard host says when a terminal has no Claude transcript to read (herdr.py, `thread`). */
const NO_TRANSCRIPT =
  /no Claude transcript found|isn't running Claude Code|has no running program/;

/**
 * What each read of a terminal's transcript means for the chat. Reads go
 * through `ScreenPoller`, at the screen's pace, and each asks only for
 * what was written after the last read's end.
 */
export class TranscriptPoll {
  /** Nothing read yet. */
  static readonly WAITING: ChatRead = { book: null, state: "waiting" };

  /** Whether the host said the terminal has no Claude transcript, so the screen should show instead. */
  static missing(error: RuntimeError): boolean {
    return NO_TRANSCRIPT.test(error.message ?? "");
  }

  /** Whether an answer holds a transcript; any other backs the poller off. */
  static good(answer: unknown): boolean {
    return Transcript.read((answer as ThreadAnswer | null)?.value) !== null;
  }

  /** The chat after a read: the new steps added, or the last chat marked not reachable. */
  static next(before: ChatRead, result: ScreenResult): ChatRead {
    if (!result.ok)
      return {
        book: before.book,
        state: "unreachable",
        reason: ScreenPoll.reason(result.error),
      };
    const { value, after } = result.value as ThreadAnswer;
    const doc = Transcript.read(value);
    return doc
      ? { book: Transcript.merge(before.book, doc, after), state: "live" }
      : {
          book: before.book,
          state: "unreachable",
          reason: "The dashboard host answered without a conversation.",
        };
  }

  /** What the view draws from a read. */
  static view(read: ChatRead): SessionChat {
    return {
      entries: read.book?.entries ?? null,
      state: read.state,
      ...(read.reason ? { reason: read.reason } : {}),
    };
  }
}
