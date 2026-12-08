import { describe, expect, it, spyOn } from "bun:test";

import type { RuntimeError } from "../types";
import { Feed } from "./feed";
import type { FeedSource, FeedState, WatchHandlers } from "./types";

const NOW = new Date("2026-11-01T10:00:00Z");
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A source the test drives: it sends stored copies and tool answers by hand. */
const driven = () => {
  let stored: (data: unknown) => void = () => undefined;
  let handlers: WatchHandlers = { onData: () => undefined };
  const writes: Array<[string, unknown]> = [];
  let stops = 0;
  const source: FeedSource = {
    subscribe: (_path, onNext) => {
      stored = onNext;
      return () => {
        stops += 1;
      };
    },
    watch: (_s, _t, _a, given) => {
      handlers = given;
      return () => {
        stops += 1;
      };
    },
    write: async (path, data) => {
      writes.push([path, data]);
    },
  };
  return {
    source,
    writes,
    stops: () => stops,
    store: (data: unknown) => stored(data),
    answer: (data: unknown, at = 1) => handlers.onData(data, at),
    fail: (error: RuntimeError) => handlers.onError?.(error),
  };
};

const accept = (d: unknown) => (typeof d === "number" ? d : null);

const start = (drive: ReturnType<typeof driven>, path?: string) => {
  const states: Array<FeedState<number>> = [];
  const stop = Feed.start(
    drive.source,
    () => NOW,
    { server: "s", tool: "t", path, accept },
    (state) => states.push(state),
  );
  return { states, stop };
};

describe("Feed.start", () => {
  it("shows live data and stores it once per signature", async () => {
    const drive = driven();
    const { states } = start(drive, "board/n");
    drive.answer(1, 5);
    drive.answer(1, 6);
    drive.answer(2, 7);
    await tick();
    expect(states.at(-1)).toEqual({
      live: 2,
      liveAt: 7,
      stored: null,
      error: null,
    });
    expect(drive.writes).toEqual([
      ["board/n", 1],
      ["board/n", 2],
    ]);
  });

  it("does not rewrite the stored copy it already holds", async () => {
    const drive = driven();
    start(drive, "board/n");
    drive.store(3);
    drive.answer(3);
    await tick();
    expect(drive.writes).toEqual([]);
  });

  it("writes again when the stored copy is gone or not one", async () => {
    const drive = driven();
    start(drive, "board/n");
    drive.store(3);
    drive.store(undefined);
    drive.answer(3);
    await tick();
    drive.store("text");
    drive.answer(3);
    await tick();
    expect(drive.writes).toEqual([
      ["board/n", 3],
      ["board/n", 3],
    ]);
  });

  it("compares with a write in flight, not the copy it replaces", async () => {
    const drive = driven();
    let release: () => void = () => undefined;
    drive.source.write = async (path, data) => {
      drive.writes.push([path, data]);
      if (data === 2) await new Promise<void>((done) => (release = done));
    };
    start(drive, "board/n");
    drive.answer(1);
    await tick();
    drive.answer(2);
    drive.store(1);
    drive.answer(1);
    release();
    await tick();
    expect(drive.writes).toEqual([
      ["board/n", 1],
      ["board/n", 2],
      ["board/n", 1],
    ]);
  });

  it("logs a stored copy that was not written, and writes it again", async () => {
    const drive = driven();
    // biome-ignore lint/nursery/usePromiseRejectErrors: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts), and this test copies it
    drive.source.write = () => Promise.reject({ code: "not_granted" });
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const { states } = start(drive, "board/n");
      drive.answer(1);
      await tick();
      expect(warn).toHaveBeenCalledWith(
        "runtime: the stored copy board/n was not written",
        { code: "not_granted" },
      );
      expect(states.at(-1)?.live).toBe(1);
      const writes: unknown[] = [];
      drive.source.write = async (_path, data) => {
        writes.push(data);
      };
      drive.answer(1);
      await tick();
      expect(writes).toEqual([1]);
    } finally {
      warn.mockRestore();
    }
  });

  it("stores nothing without a path", () => {
    const drive = driven();
    start(drive);
    drive.answer(1);
    expect(drive.writes).toEqual([]);
  });

  it("reports an answer it cannot read as tool_error", () => {
    const drive = driven();
    const { states } = start(drive);
    drive.answer("text");
    expect(states.at(-1)?.error?.code).toBe("tool_error");
  });

  it("keeps live data after a failed call, and drops it when unusable", () => {
    const drive = driven();
    const { states } = start(drive);
    drive.answer(1);
    drive.fail({ code: "server_unavailable" });
    expect(states.at(-1)?.live).toBe(1);
    drive.fail({ code: "needs_reauth" });
    expect(states.at(-1)).toEqual({
      live: null,
      liveAt: null,
      stored: null,
      error: { code: "needs_reauth" },
    });
  });

  it("stops the watch and the subscription", () => {
    const drive = driven();
    const { stop } = start(drive, "board/n");
    stop();
    expect(drive.stops()).toBe(2);
  });
});
