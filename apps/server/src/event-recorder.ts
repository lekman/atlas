/** The path an API event takes: stored in the log, then streamed to views. */
import type { AtlasEvent } from "@atlas/core";

import type { AgentActivity } from "./agent-activity";
import type { ApiStreams } from "./api-streams";
import { streamFrame } from "./api-streams";
import type { AtlasDatabase } from "./database";
import { appendEvent, type Overlay, type StoredEvent } from "./store";

/**
 * Builds the function that stores an event and streams it to every open
 * view. An enclosing transaction may pass `afterCommit`, and publication
 * waits in that list until the transaction commits.
 */
export function eventRecorder(
  database: AtlasDatabase,
  overlay: Overlay | undefined,
  streams: ApiStreams,
  activity: AgentActivity,
): (event: AtlasEvent, afterCommit?: Array<() => void>) => StoredEvent {
  return (event, afterCommit) => {
    const stored = appendEvent(database, event, new Date(), overlay);
    const notify = () => {
      if (event.type === "agent-returned") activity.forget(event.agentId);
      streams.broadcast(streamFrame(stored));
    };
    if (afterCommit) afterCommit.push(notify);
    else notify();
    return stored;
  };
}
