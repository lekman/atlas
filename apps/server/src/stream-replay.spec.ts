import { describe, expect, test } from "bun:test";
import type { AtlasEvent } from "@atlas/core";
import { sampleDataset, sampleScript } from "@atlas/fixtures";

import { openDatabase } from "./database";
import { appendEvent, seedDataset } from "./store";
import { replayTo } from "./stream-replay";

const events = sampleScript.filter(
  (step): step is AtlasEvent => step.type !== "reset",
);

describe("stream replay", () => {
  test("sends what was missed, then the build and the connected comment", () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    appendEvent(database, events[0]);
    appendEvent(database, events[1]);
    const frames: string[] = [];
    const replay = replayTo(
      database,
      1,
      "b1",
      (frame) => frames.push(frame),
      (stored) => `frame ${stored.sequence}`,
    );
    replay.pull();
    expect(frames).toEqual([
      "frame 2",
      'event: build\ndata: {"build":"b1"}\n\n',
      ": connected\n\n",
    ]);
  });

  test("holds the latest refresh until caught up, then passes frames on", () => {
    const database = openDatabase(":memory:");
    const frames: string[] = [];
    const replay = replayTo(
      database,
      undefined,
      undefined,
      (frame) => frames.push(frame),
      () => "",
    );
    replay.live("event: refresh\ndata: 1\n\n");
    replay.live("event: refresh\ndata: 2\n\n");
    expect(frames).toEqual([]);
    replay.pull();
    expect(frames).toEqual(["event: refresh\ndata: 2\n\n", ": connected\n\n"]);
    replay.live("event: atlas\n\n");
    expect(frames.at(-1)).toBe("event: atlas\n\n");
  });
  test("holds a frame that is not in the log, and drops an event frame, until caught up", () => {
    const database = openDatabase(":memory:");
    const frames: string[] = [];
    const replay = replayTo(
      database,
      undefined,
      undefined,
      (frame) => frames.push(frame),
      () => "",
    );
    const document =
      'event: sidebar-doc\ndata: {"path":"a.md","version":2}\n\n';
    replay.live("id: 9\nevent: atlas\ndata: {}\n\n");
    replay.live(document);
    expect(frames).toEqual([]);
    replay.pull();
    expect(frames).toEqual([document, ": connected\n\n"]);
  });
});
