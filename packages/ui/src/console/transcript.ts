/** One step of the Claude conversation behind a terminal, as `herdr_thread` reads it with `detail`. */
export interface TranscriptEntry {
  /** user, assistant, tool, result, thinking or summary. */
  role: string;
  /** When it was written, ISO 8601. */
  at: string;
  /** What was typed or written; a tool call's one-line summary; a tool's output. */
  text: string;
  /** An id that stays the same from read to read; missing from an older host. */
  id?: string;
  /** The tool's name, for a tool call. */
  tool?: string;
  /** The call a result answers, on both the call and its result. */
  toolUseId?: string;
  /** A tool call's input, as indented JSON. */
  input?: string;
  /** The texts of the input the host cut short, as JSON Pointers such as "/old_string". */
  inputCut?: string[];
  /** Whether a tool's result is an error. */
  isError?: boolean;
  /** The reply a step of the agent's belongs to; its blocks share it. */
  messageId?: string;
  /** The reply's `usage.output_tokens` as the record gave it. */
  outputTokens?: number;
}

/** The host's answer to one read. */
export interface TranscriptDoc {
  /** The Claude session the transcript belongs to; null from an older host. */
  sessionId: string | null;
  /** Where the next read starts: pass it back as `after`. Null from an older host. */
  size: number | null;
  /** Where this read started in the transcript. */
  from: number | null;
  /** The steps it read, oldest first. */
  entries: TranscriptEntry[];
}

/** What the chat keeps of a terminal's transcript between reads. */
export interface TranscriptBook {
  sessionId: string | null;
  /** Where the next read starts, or null to read the end again. */
  size: number | null;
  /** The steps so far, oldest first, at most `Transcript.KEEP`. */
  entries: readonly TranscriptEntry[];
}

const isEntry = (e: unknown): e is TranscriptEntry =>
  typeof e === "object" &&
  e !== null &&
  typeof (e as TranscriptEntry).role === "string" &&
  typeof (e as TranscriptEntry).at === "string" &&
  typeof (e as TranscriptEntry).text === "string";

const count = (n: unknown) =>
  typeof n === "number" && Number.isInteger(n) && n >= 0 ? n : null;

/**
 * Reading the Claude transcript behind a terminal a little at a time. The
 * first read takes the end of the transcript; each read after it passes
 * the last read's `size` as `after`, so the host reads only what was
 * written since, and each poll stays small.
 */
export class Transcript {
  /** The most steps the chat keeps; older ones fall off the top. */
  static readonly KEEP = 400;
  /** The most steps one read returns. */
  static readonly LIMIT = 150;

  /** The host's answer, or null when it isn't one. */
  static read(value: unknown): TranscriptDoc | null {
    if (typeof value !== "object" || value === null) return null;
    const doc = value as Record<string, unknown>;
    if (!Array.isArray(doc.entries)) return null;
    return {
      sessionId: typeof doc.sessionId === "string" ? doc.sessionId : null,
      size: count(doc.size),
      from: count(doc.from),
      entries: doc.entries.filter(isEntry),
    };
  }

  /** The arguments of the next read: after the last read's end, once there is one. */
  static args(
    address: string,
    book: TranscriptBook | null,
  ): { address: string; detail: true; limit: number; after?: number } {
    const after = book?.size ?? null;
    return {
      address,
      detail: true,
      limit: Transcript.LIMIT,
      ...(after !== null ? { after } : {}),
    };
  }

  /**
   * The book after a read that was asked for `after` this byte. A read
   * that carries on from the book's end adds its steps; any other (a new
   * session, a transcript that was cut, an older host with no cursor)
   * replaces them. A read with nothing new keeps the same book, so a view
   * keyed on it does not draw again. A new session's first read leaves no
   * cursor, so the read after it takes the session's end whole.
   */
  static merge(
    book: TranscriptBook | null,
    doc: TranscriptDoc,
    after: number | undefined,
  ): TranscriptBook {
    const carriesOn =
      book !== null &&
      after !== undefined &&
      doc.sessionId === book.sessionId &&
      doc.from === after;
    if (carriesOn && doc.entries.length === 0 && doc.size === book.size)
      return book;
    const before = carriesOn ? book.entries : [];
    const known = new Set(before.map((e) => e.id).filter(Boolean));
    const added = doc.entries.filter((e) => !e.id || !known.has(e.id));
    // A new session read from the old session's cursor misses its start; the next read takes its end again.
    const newSession =
      book !== null && after !== undefined && doc.sessionId !== book.sessionId;
    return {
      sessionId: doc.sessionId,
      size: newSession ? null : doc.size,
      entries: [...before, ...added].slice(-Transcript.KEEP),
    };
  }
}
