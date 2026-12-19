// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, test } from "bun:test";

import { FakeStream } from "../tests/live-harness";
import { followStream, type StreamListeners } from "./live-stream";

/** Follows a stream whose every open is recorded, with listeners that count calls. */
function follow() {
  const streams: FakeStream[] = [];
  const heard = { atlas: 0, refresh: 0, build: 0 };
  const listeners: StreamListeners = {
    atlas: () => heard.atlas++,
    refresh: () => heard.refresh++,
    build: () => heard.build++,
  };
  const stop = followStream(() => {
    const stream = new FakeStream(`/api/stream?after=${streams.length}`);
    streams.push(stream);
    return stream as unknown as EventSource;
  }, listeners);
  return { streams, heard, stop };
}

/** The browser gives up on a stream: closed, then an error. */
function giveUp(stream: FakeStream | undefined) {
  stream!.readyState = 2;
  stream!.dispatchEvent(new Event("error"));
}

describe("followStream", () => {
  test("passes each kind of message to its listener", () => {
    const { streams, heard } = follow();
    streams[0]?.send(1, {});
    streams[0]?.dispatchEvent(new MessageEvent("refresh", { data: "{}" }));
    streams[0]?.dispatchEvent(new MessageEvent("build", { data: "{}" }));
    expect(heard).toEqual({ atlas: 1, refresh: 1, build: 1 });
  });

  test("stops listening and closes the stream when stopped", () => {
    const { streams, heard, stop } = follow();
    stop();
    streams[0]?.dispatchEvent(new MessageEvent("refresh", { data: "{}" }));
    expect(heard.refresh).toBe(0);
    expect(streams[0]?.closed).toBe(true);
  });

  test("reopens a stream the browser gave up on, and listens to the new one", async () => {
    const { streams, heard, stop } = follow();
    giveUp(streams[0]);
    expect(streams[0]?.closed).toBe(true);
    await Bun.sleep(1100);
    expect(streams.map((stream) => stream.url)).toEqual([
      "/api/stream?after=0",
      "/api/stream?after=1",
    ]);
    streams[1]?.send(2, {});
    expect(heard.atlas).toBe(1);
    stop();
    expect(streams[1]?.closed).toBe(true);
  });

  test("does not reopen after it is stopped", async () => {
    const { streams, stop } = follow();
    giveUp(streams[0]);
    stop();
    await Bun.sleep(1100);
    expect(streams).toHaveLength(1);
  });

  test("leaves the stream to the browser while it is still reconnecting", () => {
    const { streams } = follow();
    streams[0]?.dispatchEvent(new Event("error"));
    expect(streams[0]?.closed).toBe(false);
    expect(streams).toHaveLength(1);
  });
});
