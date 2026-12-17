/** The options and shared shapes of `Runtime`. */
import type { RuntimeError, WatchOptions } from "../types";

/** What a feed knows at any moment. Panels show `live ?? stored`. */
export interface FeedState<T> {
  live: T | null;
  /** When the live data was read, in epoch milliseconds. */
  liveAt: number | null;
  stored: T | null;
  error: RuntimeError | null;
}

/** The tool a feed watches, and how it reads and stores the answers. */
export interface FeedOptions<T> {
  server: string;
  tool: string;
  args?: Record<string, unknown> | null;
  /** The stored copy's path, `board/<name>`. Without one, nothing is stored. */
  path?: string;
  /** Checks a tool result's data or a stored copy; null when it is not one. */
  accept: (data: unknown) => T | null;
  /**
   * Compared with the stored copy's: an answer is written when they
   * differ, so a missing copy or a failed write is written again. Default:
   * the JSON.
   */
  signature?: (data: T) => string;
  /** The document to store; default the data itself. */
  toStored?: (data: T, now: Date) => unknown;
  watch?: WatchOptions;
  /** `accept` gets the result as the host sent it, not its data. */
  raw?: boolean;
}

/** How a `Runtime` reads the time and whether connectors answer. */
export interface RuntimeOptions {
  now?: () => Date;
  /**
   * The connectors (calendars, trackers) that can answer here: all, none, or
   * the named ones. All by default when there is a host; the Atlas server's
   * page has the ones the server signs in to itself.
   */
  connectors?: boolean | readonly string[];
}

/** What a tool watch hands its results and errors to. */
export interface WatchHandlers {
  onData: (data: unknown, at: number) => void;
  onError?: (error: RuntimeError) => void;
  /** Hand over the result as the host sent it, for tools whose answer `toolData` can't read. */
  raw?: boolean;
}

/** The tool a watch calls. */
export interface ToolCall {
  server: string;
  tool: string;
  args: Record<string, unknown> | null;
}

/** The parts of `Runtime` a feed uses. */
export interface FeedSource {
  subscribe(
    path: string,
    onNext: (data: unknown) => void,
    onError?: (error: RuntimeError) => void,
  ): () => void;
  watch(
    server: string,
    tool: string,
    args: Record<string, unknown> | null,
    handlers: WatchHandlers,
    options?: WatchOptions,
  ): () => void;
  write(path: string, data: unknown): Promise<void>;
}
