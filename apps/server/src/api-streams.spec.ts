// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json

import { beforeEach, describe, expect, test } from "bun:test";
import type { AtlasEvent } from "@atlas/core";
import { sampleDataset, sampleScript } from "@atlas/fixtures";

import { createStreams, refreshFrame, streamFrame } from "./api-streams";
import { type AtlasDatabase, openDatabase } from "./database";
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

  test("S3: replays past the first page before live events", async () => {
    const event = {
      type: "status-change",
      agentId: "invoices",
      to: "waiting",
      text: "Review",
    };
    for (let i = 0; i < 513; i++) appendEvent(database, event);
    const streams = createStreams(database);
    const response = streams.open(
      new Request("http://atlas.test/api/stream?after=0"),
    );
    streams.broadcast(streamFrame(appendEvent(database, event)));
    streams.broadcast(refreshFrame(null));
    const frames = await readUntil(response, "event: refresh");
    streams.closeAll();
    const ids = [...frames.matchAll(/^id: (\d+)/gm)];
    expect(ids.map((match) => Number(match[1]))).toEqual(
      Array.from({ length: 514 }, (_, i) => i + 1),
    );
  });

  test("a reader that cancels ends its stream", async () => {
    const streams = createStreams(database);
    const response = streams.open(new Request("http://atlas.test/api/stream"));
    expect(streams.count()).toBe(1);
    await response.body!.cancel();
    expect(streams.count()).toBe(0);
  });

  test("a request that ended before the stream started gets nothing and leaves no stream open", async () => {
    appendEvent(database, events[0]!);
    const controller = new AbortController();
    controller.abort();
    const streams = createStreams(database);
    const response = streams.open(
      new Request("http://atlas.test/api/stream?after=0", {
        signal: controller.signal,
      }),
    );
    expect(streams.count()).toBe(0);
    expect(await response.text()).toBe("");
  });
});
