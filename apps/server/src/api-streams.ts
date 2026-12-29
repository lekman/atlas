/**
 * The event stream: server-sent events each open page reads. A new event
 * goes to every open stream, and a change in what views show sends a
 * `refresh` so pages reload the dataset.
 */
import type { AtlasDatabase } from "./database";
import type { StoredEvent } from "./store";
import { openStream, type StreamRegistry } from "./stream-open";

/** One stored event as a server-sent event, with its sequence as the id. */
export function streamFrame(stored: StoredEvent): string {
  return `id: ${stored.sequence}\nevent: atlas\ndata: ${JSON.stringify(stored)}\n\n`;
}

/**
 * Tells every open page that the task database changed, so it reloads the
 * dataset. It carries no id, so a page's place in the event log stays
 * where it was.
 */
export function refreshFrame(lastRefresh: string | null): string {
  return `event: refresh\ndata: ${JSON.stringify({ lastRefresh })}\n\n`;
}

/** The open streams, and how to open, reach and end them. */
export interface ApiStreams {
  /** Sends one frame to every open stream. */
  broadcast(frame: string): void;
  /** Opens a stream for one request: what it missed first, then each new frame. */
  open(request: Request): Response;
  /** How many streams are open. */
  count(): number;
  /** Ends every open stream, for a clean shutdown. */
  closeAll(): void;
}

/** The last event a request says it saw: Last-Event-ID, or `?after=`. */
function lastSeen(request: Request): number | undefined {
  // A reconnecting browser names the last event it saw in Last-Event-ID; a
  // page opening the stream for the first time names it in ?after=.
  const named =
    request.headers.get("last-event-id") ??
    new URL(request.url).searchParams.get("after");
  return named && /^\d+$/.test(named) ? Number(named) : undefined;
}

/** The streams of one server. `build` names this run, sent to each new stream. */
export function createStreams(
  database: AtlasDatabase,
  build?: string,
): ApiStreams {
  const registry: StreamRegistry = { writers: new Set(), closers: new Set() };
  return {
    broadcast(frame) {
      for (const write of registry.writers) write(frame);
    },
    open: (request) =>
      openStream(request, {
        registry,
        database,
        build,
        after: lastSeen(request),
        toFrame: streamFrame,
      }),
    count: () => registry.writers.size,
    closeAll() {
      for (const finish of [...registry.closers]) finish();
    },
  };
}
