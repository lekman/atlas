import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { createAgentActivity } from "./agent-activity";
import type { ApiStreams } from "./api-streams";
import { openDatabase } from "./database";
import { eventRecorder } from "./event-recorder";
import { listEvents, seedDataset } from "./store";

const event = {
  type: "agent-message",
  from: sampleDataset.agents[0]?.id ?? "",
  to: sampleDataset.agents[1]?.id ?? "",
  text: "hello",
} as const;

/** Streams that keep each frame they are asked to send. */
function streams(frames: string[]): ApiStreams {
  return {
    broadcast: (frame) => frames.push(frame),
    open: () => new Response(),
    count: () => 0,
    closeAll: () => undefined,
  };
}

describe("event recorder", () => {
  test("stores the event and streams it at once", () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    const frames: string[] = [];
    const record = eventRecorder(
      database,
      undefined,
      streams(frames),
      createAgentActivity(),
    );
    const stored = record(event);
    expect(listEvents(database)).toEqual([stored]);
    expect(frames).toHaveLength(1);
  });

  test("streams after the commit when the caller defers", () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    const frames: string[] = [];
    const record = eventRecorder(
      database,
      undefined,
      streams(frames),
      createAgentActivity(),
    );
    const later: Array<() => void> = [];
    record(event, later);
    expect(frames).toHaveLength(0);
    for (const notify of later) notify();
    expect(frames).toHaveLength(1);
  });
});
