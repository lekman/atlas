import { sampleDataset, sampleScript } from "@atlas/fixtures";
import type { AtlasEvent } from "@atlas/core";
import { beforeEach, describe, expect, test } from "bun:test";

import { createStreams, refreshFrame, streamFrame } from "./api-streams";
import { openDatabase, type AtlasDatabase } from "./database";
import { appendEvent, seedDataset } from "./store";

const events = sampleScript.filter(
  (step): step is AtlasEvent => step.type !== "reset",
);

let database: AtlasDatabase;

beforeEach(() => {
  database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
});

/** Reads a stream until its text holds `until`. */
async function readUntil(response: Response, until: string): Promise<string> {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let text = "";
  while (!text.includes(until)) {
    const { value, done } = await reader.read();
    if (done) break;
    text += decoder.decode(value);
  }
  reader.releaseLock();
  return text;
}

describe("frames", () => {
  test("an event frame carries its sequence as the id", () => {
    const stored = appendEvent(database, events[0]!);
    expect(streamFrame(stored)).toBe(
      `id: ${stored.sequence}\nevent: atlas\ndata: ${JSON.stringify(stored)}\n\n`,
    );
  });

  test("a refresh frame carries no id", () => {
    expect(refreshFrame(null)).toBe(
      'event: refresh\ndata: {"lastRefresh":null}\n\n',
    );
  });
});

describe("createStreams", () => {
  test("opens a stream, sends what it missed, then each broadcast", async () => {
    const missed = appendEvent(database, events[0]!);
    const streams = createStreams(database);
    const controller = new AbortController();
    const response = streams.open(
      new Request("http://atlas.test/api/stream?after=0", {
        signal: controller.signal,
      }),
    );
    expect(response.headers.get("content-type")).toStartWith(
      "text/event-stream",
    );
    expect(streams.count()).toBe(1);
    const opened = await readUntil(response, ": connected");
    expect(opened).toStartWith(`id: ${missed.sequence}\n`);
    streams.broadcast(refreshFrame("2026-03-12T09:00:00Z"));
    expect(await readUntil(response, "event: refresh")).toContain(
      "2026-03-12T09:00:00Z",
    );
    controller.abort();
    expect(streams.count()).toBe(0);
  });

  test("sends the build first, and closeAll ends every stream", async () => {
    const streams = createStreams(database, "0.0.0-test-abc");
    const response = streams.open(new Request("http://atlas.test/api/stream"));
    expect(await readUntil(response, ": connected")).toStartWith(
      'event: build\ndata: {"build":"0.0.0-test-abc"}',
    );
    streams.closeAll();
    expect(streams.count()).toBe(0);
  });

  test("a reader that cancels ends its stream", async () => {
    const streams = createStreams(database);
    const response = streams.open(new Request("http://atlas.test/api/stream"));
    expect(streams.count()).toBe(1);
    await response.body!.cancel();
    expect(streams.count()).toBe(0);
  });

  test("replays every missed event, past one page of the log", async () => {
    for (let i = 0; i < 250; i++)
      appendEvent(database, {
        type: "status-change",
        agentId: "release",
        to: "waiting",
        text: `Waiting ${i}`,
      });
    const streams = createStreams(database);
    const controller = new AbortController();
    const response = streams.open(
      new Request("http://atlas.test/api/stream?after=0", {
        signal: controller.signal,
      }),
    );
    const text = await readUntil(response, ": connected");
    expect(text.match(/^id: /gm)).toHaveLength(250);
    expect(text).toContain("id: 250\n");
    controller.abort();
  });

  test("a request that ended before the stream started leaves no stream open", () => {
    const controller = new AbortController();
    controller.abort();
    const streams = createStreams(database);
    streams.open(
      new Request("http://atlas.test/api/stream", {
        signal: controller.signal,
      }),
    );
    expect(streams.count()).toBe(0);
  });
});
