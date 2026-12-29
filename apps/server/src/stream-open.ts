/**
 * Opens one event stream for a request: what the client missed first, then
 * each new frame, with a comment now and then so proxies keep it open.
 */
import type { AtlasDatabase } from "./database";
import type { StoredEvent } from "./store";
import { replayTo } from "./stream-replay";

/** How often an idle stream sends a comment, so proxies keep it open. */
const keepAliveMilliseconds = 25_000;

/** The open streams of a server: where each writes, and how each ends. */
export interface StreamRegistry {
  writers: Set<(text: string) => void>;
  closers: Set<() => void>;
}

/** What one stream needs besides its request. */
export interface StreamContext {
  registry: StreamRegistry;
  database: AtlasDatabase;
  /** Names this run, sent to each new stream. */
  build: string | undefined;
  /** The last event the client says it saw. */
  after: number | undefined;
  /** Turns a stored event into its frame. */
  toFrame: (stored: StoredEvent) => string;
}

/** Set once the stream starts. A write that fails before then ends nothing. */
interface StreamState {
  finish?: () => void;
  replay?: () => void;
}

/** Registers a stream, replays what it missed and keeps it alive. */
function startStream(
  controller: ReadableStreamDefaultController<Uint8Array>,
  request: Request,
  context: StreamContext,
  state: StreamState,
) {
  const { registry, database, build, after, toFrame } = context;
  // A client that left before the stream started gets nothing, and the
  // stream is never registered.
  if (request.signal.aborted) {
    controller.close();
    return;
  }
  const encoder = new TextEncoder();
  const write = (text: string) => {
    try {
      controller.enqueue(encoder.encode(text));
    } catch {
      state.finish?.();
    }
  };
  const { live, pull } = replayTo(database, after, build, write, toFrame);
  state.replay = pull;
  pull();
  const timer = setInterval(
    () => write(": keep-alive\n\n"),
    keepAliveMilliseconds,
  );
  const end = () => {
    clearInterval(timer);
    state.replay = undefined;
    registry.writers.delete(live);
    registry.closers.delete(end);
    request.signal.removeEventListener("abort", end);
    try {
      controller.close();
    } catch {
      // Already closed by the client.
    }
  };
  state.finish = end;
  registry.writers.add(live);
  registry.closers.add(end);
  request.signal.addEventListener("abort", end);
}

/** Opens a stream for `request` and registers it in `context.registry`. */
export function openStream(request: Request, context: StreamContext): Response {
  const state: StreamState = {};
  const body = new ReadableStream<Uint8Array>({
    start: (controller) => startStream(controller, request, context, state),
    pull() {
      try {
        state.replay?.();
      } catch (error) {
        state.finish?.();
        throw error;
      }
    },
    cancel: () => state.finish?.(),
  });
  return new Response(body, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
