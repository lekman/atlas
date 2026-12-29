/**
 * What a new event stream sends before it goes live: the events the client
 * missed, one page for each read, and then the build and the latest refresh.
 */
import type { AtlasDatabase } from "./database";
import { listEvents, type StoredEvent } from "./store";

/** Bound the number of stored frames queued for each read. */
const replayPageSize = 256;

/**
 * Replays the log after `cursor` one page per `pull`. A new event is also in
 * SQLite during the replay, so its frame is dropped and a later page sends
 * it. Frames that are not in the log are held until the stream is live: the
 * latest refresh, and every other frame, such as a sidebar document's, in
 * the order it came. `toFrame` turns a stored event into its frame.
 */
export function replayTo(
  database: AtlasDatabase,
  cursor: number | undefined,
  build: string | undefined,
  write: (frame: string) => void,
  toFrame: (stored: StoredEvent) => string,
) {
  let refresh: string | undefined;
  const held: string[] = [];
  let caughtUp = false;
  return {
    live(frame: string) {
      if (caughtUp) write(frame);
      else if (frame.startsWith("id: ")) return;
      else if (frame.startsWith("event: refresh")) refresh = frame;
      else held.push(frame);
    },
    pull() {
      if (caughtUp) return;
      if (cursor !== undefined) {
        const page = listEvents(database, cursor, replayPageSize);
        for (const missed of page) {
          write(toFrame(missed));
          cursor = missed.sequence;
        }
        if (page.length === replayPageSize) return;
      }
      caughtUp = true;
      if (build) write(`event: build\ndata: ${JSON.stringify({ build })}\n\n`);
      if (refresh) write(refresh);
      for (const frame of held.splice(0)) write(frame);
      write(": connected\n\n");
    },
  };
}
