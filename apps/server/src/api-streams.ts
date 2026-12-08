/**
 * The event stream: server-sent events each open page reads. A new event
 * goes to every open stream, and a change in what views show sends a
 * `refresh` so pages reload the dataset.
 */
import type { AtlasDatabase } from "./database";
import { listEvents, type StoredEvent } from "./store";

/** How often an idle stream sends a comment, so proxies keep it open. */
const keepAliveMilliseconds = 25_000;
/** How many missed events a reconnecting stream reads from the log at a time. */
const replayPage = 200;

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

/** Every event after `after`, read a page at a time, oldest first. */
function* eventsSince(
  database: AtlasDatabase,
  after: number,
): Generator<StoredEvent> {
  let last = after;
  for (;;) {
    const page = listEvents(database, last, replayPage);
    yield* page;
    if (page.length < replayPage) return;
    last = page[page.length - 1]!.sequence;
  }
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
  const writers = new Set<(text: string) => void>();
  const closers = new Set<() => void>();

  function open(request: Request): Response {
    const after = lastSeen(request);
    const encoder = new TextEncoder();
    // Set once the stream starts. A write that fails before then ends nothing.
    let finish: (() => void) | undefined;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        const write = (text: string) => {
          try {
            controller.enqueue(encoder.encode(text));
          } catch {
            finish?.();
          }
        };
        // A browser that reconnects names the last event it saw; send what
        // it missed before anything new.
        if (after !== undefined)
          for (const missed of eventsSince(database, after))
            write(streamFrame(missed));
        if (build)
          write(`event: build\ndata: ${JSON.stringify({ build })}\n\n`);
        write(": connected\n\n");
        const timer = setInterval(
          () => write(": keep-alive\n\n"),
          keepAliveMilliseconds,
        );
        const end = () => {
          clearInterval(timer);
          writers.delete(write);
          closers.delete(end);
          request.signal.removeEventListener("abort", end);
          try {
            controller.close();
          } catch {
            // Already closed by the client.
          }
        };
        finish = end;
        writers.add(write);
        closers.add(end);
        request.signal.addEventListener("abort", end);
        // A client that left before the stream started never fires abort.
        if (request.signal.aborted) end();
      },
      cancel() {
        finish?.();
      },
    });
    return new Response(body, {
      headers: {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      },
    });
  }

  return {
    broadcast(frame) {
      for (const write of writers) write(frame);
    },
    open,
    count: () => writers.size,
    closeAll() {
      for (const finish of [...closers]) finish();
    },
  };
}
