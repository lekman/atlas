import { describe, expect, it } from "bun:test";

import { OPEN_ASKS_MS, QUIET_MS, WaitingRefresh } from "./waiting-refresh";

describe("WaitingRefresh", () => {
  it("reads every minute while an ask is open, every five minutes otherwise", () => {
    expect(WaitingRefresh.interval(2)).toBe(OPEN_ASKS_MS);
    expect(OPEN_ASKS_MS).toBe(60_000);
    expect(WaitingRefresh.interval(0)).toBe(QUIET_MS);
    expect(QUIET_MS).toBe(300_000);
  });

  it("calls each listener on notify until it stops", () => {
    let first = 0;
    let second = 0;
    const stopFirst = WaitingRefresh.subscribe(() => first++);
    const stopSecond = WaitingRefresh.subscribe(() => second++);
    WaitingRefresh.notify();
    stopFirst();
    WaitingRefresh.notify();
    stopSecond();
    WaitingRefresh.notify();
    expect([first, second]).toEqual([1, 2]);
  });

  it("lets a listener stop itself while being called", () => {
    let calls = 0;
    const stop = WaitingRefresh.subscribe(() => {
      calls++;
      stop();
    });
    WaitingRefresh.notify();
    WaitingRefresh.notify();
    expect(calls).toBe(1);
  });
});

describe("WaitingRefresh.feed", () => {
  it("watches waiting_on_you at the interval for the open asks", () => {
    expect(WaitingRefresh.feed(1).watch?.refetchInterval).toBe(OPEN_ASKS_MS);
    expect(WaitingRefresh.feed(0).watch?.refetchInterval).toBe(QUIET_MS);
    expect(WaitingRefresh.feed(0).tool).toBe("waiting_on_you");
  });

  it("stores the answer with the time it was stored, keyed by its items", () => {
    const options = WaitingRefresh.feed(0);
    const doc = { items: [{ kind: "question" as const, ask: "Ship it?" }] };
    expect(options.toStored?.(doc, new Date("2026-12-30T08:00:00Z"))).toEqual({
      ...doc,
      storedAt: "2026-12-30T08:00:00.000Z",
    });
    expect(options.signature?.(doc)).toBe(JSON.stringify(doc.items));
    expect(options.accept({ nope: true })).toBeNull();
  });
});
