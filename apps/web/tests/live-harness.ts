/**
 * Stand-ins for the browser's event stream and the server, for the live
 * link's specs.
 */
import type { AtlasEvent } from "@atlas/core";

import type { LiveEnvironment } from "../src/live-link";

/** An event the specs send and expect back. */
export const statusChange: AtlasEvent = {
  type: "status-change",
  agentId: "test-runner",
  to: "running",
  text: "Picked up the tests",
};

/** A stream the test writes to, standing in for the browser's EventSource. */
export class FakeStream extends EventTarget {
  closed = false;
  readyState = 1;
  constructor(readonly url: string) {
    super();
  }
  close() {
    this.closed = true;
  }
  send(sequence: number, event: unknown) {
    this.dispatchEvent(
      new MessageEvent("atlas", {
        data: JSON.stringify({ sequence, event }),
        lastEventId: String(sequence),
      }),
    );
  }
}

/** A link environment that records the streams it opens and the events it posts. */
export function harness(status = 201) {
  const streams: FakeStream[] = [];
  const posts: { url: string; body: string }[] = [];
  const problems: string[] = [];
  const environment: LiveEnvironment = {
    openStream(url) {
      const stream = new FakeStream(url);
      streams.push(stream);
      return stream as unknown as EventSource;
    },
    async fetch(url, init) {
      posts.push({ url, body: String(init?.body) });
      return new Response(null, { status });
    },
  };
  return { environment, streams, posts, problems };
}
