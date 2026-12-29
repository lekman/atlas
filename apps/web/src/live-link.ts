// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
/**
 * The page's live link to the server: the events the stream brings, and the
 * events this page sends back.
 *
 * An event this page sends is applied on the page straight away, and then
 * comes back on the stream like every other event. The echo is recognised
 * and skipped, so the log shows it once.
 */
import { AtlasEvent, type Dataset } from "@atlas/core";

import type { Fetcher, Snapshot } from "./live";
import { eventHistory } from "./live-history";
import { followStream } from "./live-stream";

/** JSON with every object's keys sorted, so two equal events compare equal. */
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, inner: unknown) =>
    inner && typeof inner === "object" && !Array.isArray(inner)
      ? Object.fromEntries(
          Object.entries(inner).sort(([left], [right]) =>
            left < right ? -1 : left > right ? 1 : 0,
          ),
        )
      : inner,
  );
}

/** The parts of the browser the link uses, so tests can stand in for them. */
export interface LiveEnvironment {
  openStream(url: string): EventSource;
  fetch: Fetcher;
}

/** The link `createLiveLink` makes, in the shape `AtlasShell` takes. */
export interface LiveLink {
  /** For `AtlasShell`'s `subscribe`: applies every event from the stream. */
  subscribe(fire: (event: AtlasEvent) => void): () => void;
  /** For `AtlasShell`'s `onEvent`: sends an event made on this page to the server. */
  report(event: AtlasEvent): void;
  /**
   * A snapshot loaded again, with the events this page received after the
   * server read it applied on top. Undefined asks the page to keep its
   * current view while another snapshot loads.
   */
  catchUp(snapshot: Snapshot): Dataset | undefined;
}

/** The console warning the link gives a problem by default. */
function warn(message: string, cause?: unknown) {
  if (cause === undefined) console.warn(message);
  else console.warn(message, cause);
}

/**
 * A live link that starts after the event `after`. `onProblem` hears what
 * went wrong, with the error when there is one, without stopping the page.
 */
export function createLiveLink(
  after: number,
  environment: LiveEnvironment = {
    openStream: (url) => new EventSource(url),
    fetch: (url, init) => fetch(url, init),
  },
  onProblem: (message: string, cause?: unknown) => void = warn,
  /** Reload after a source change or a refused local edit. */
  onRefresh?: () => void,
  /** Called when the stream reconnects to a newer build of the server. */
  onNewBuild?: () => void,
): LiveLink {
  let build: string | undefined;
  const fromServer = new WeakSet<AtlasEvent>();
  const sentFromHere = new Set<{ key: string; event: AtlasEvent }>();
  const history = eventHistory(onProblem, onRefresh);

  return {
    subscribe(fire) {
      const receive = (message: MessageEvent<string>) => {
        let event: AtlasEvent;
        try {
          event = AtlasEvent.parse(JSON.parse(message.data).event);
        } catch (error) {
          onProblem("skipped an event the model does not recognise", error);
          return;
        }
        if (message.lastEventId) {
          after = Number(message.lastEventId);
          history.add(after, event);
        }
        const key = canonical(event);
        for (const pending of sentFromHere) {
          if (pending.key !== key) continue;
          sentFromHere.delete(pending);
          return;
        }
        fromServer.add(event);
        fire(event);
      };
      // The first build seen is this page's; a different one after a
      // reconnect means a deploy, and the page reloads to pick it up.
      const announce = (message: MessageEvent<string>) => {
        let next: unknown;
        try {
          next = JSON.parse(message.data).build;
        } catch (error) {
          onProblem("skipped a build message that is not JSON", error);
          return;
        }
        if (typeof next !== "string") return;
        if (build === undefined) build = next;
        else if (next !== build) onNewBuild?.();
      };
      return followStream(
        () => environment.openStream(`/api/stream?after=${after}`),
        { atlas: receive, refresh: () => onRefresh?.(), build: announce },
      );
    },

    catchUp: (snapshot) =>
      history.catchUp(
        snapshot,
        [...sentFromHere].map((pending) => pending.event),
      ),

    report(event) {
      if (fromServer.has(event)) return;
      const pending = { key: canonical(event), event };
      sentFromHere.add(pending);
      environment
        .fetch("/api/events", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(event),
        })
        .then((response) => {
          if (response.ok) return;
          sentFromHere.delete(pending);
          onProblem(`the server refused the event (${response.status})`);
          onRefresh?.();
        })
        .catch((error: unknown) => {
          sentFromHere.delete(pending);
          onProblem("the event did not reach the server", error);
          onRefresh?.();
        });
    },
  };
}
