import { describe, expect, it } from "bun:test";

import { FakeStore } from "./store";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("FakeStore.copy", () => {
  it("copies through JSON and reads undefined as null", () => {
    const data = { a: [1, 2] };
    const copied = FakeStore.copy(data);
    expect(copied).toEqual(data);
    expect(copied).not.toBe(data);
    expect(FakeStore.copy(undefined)).toBeNull();
    expect(FakeStore.copy(null)).toBeNull();
  });
});

describe("FakeStore.snapshot", () => {
  it("reports a missing document as not there", () => {
    const snap = FakeStore.snapshot(new Map(), "board/x");
    expect(snap.id).toBe("board/x");
    expect(snap.exists).toBe(false);
    expect(snap.data()).toBeNull();
  });
});

describe("FakeStore.create", () => {
  it("writes, reads and deletes in the map it was given", async () => {
    const docs = new Map<string, unknown>();
    const doc = FakeStore.create(docs).doc("board/x");
    const value = { n: 1 };
    await doc.set(value);
    value.n = 2;
    expect(docs.get("board/x")).toEqual({ n: 1 });
    expect((await doc.get()).data()).toEqual({ n: 1 });
    await doc.delete();
    expect((await doc.get()).exists).toBe(false);
  });

  it("tells a listener now and after each write, until it unsubscribes", async () => {
    const doc = FakeStore.create(new Map()).doc("board/x");
    const seen: unknown[] = [];
    const stop = doc.onSnapshot((snap) => seen.push(snap.data()));
    await tick();
    await doc.set({ n: 1 });
    stop();
    await doc.set({ n: 2 });
    expect(seen).toEqual([null, { n: 1 }]);
  });

  it("skips the first report for a listener that left before it ran", async () => {
    const doc = FakeStore.create(new Map()).doc("board/x");
    const seen: unknown[] = [];
    doc.onSnapshot((snap) => seen.push(snap.data()))();
    await tick();
    expect(seen).toEqual([]);
  });
});
