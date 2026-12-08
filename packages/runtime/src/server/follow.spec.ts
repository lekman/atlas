import { describe, expect, it } from "bun:test";

import type { DocSnapshot } from "../types";
import { DocFollowers } from "./follow";
import type { ServerStream, StoredAnswer } from "./types";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

/** An event stream the test drives by hand. */
function stream() {
  const listeners = new Map<string, (event: { data?: string }) => void>();
  let closed = false;
  const fake: ServerStream = {
    addEventListener: (type, listener) => listeners.set(type, listener),
    close: () => {
      closed = true;
    },
  };
  return {
    fake,
    emit: (type: string, data?: unknown) =>
      listeners.get(type)?.({ data: JSON.stringify(data) }),
    closed: () => closed,
  };
}

describe("DocFollowers", () => {
  it("reads a document again on a newer event and tells its followers", async () => {
    const s = stream();
    let answer: StoredAnswer = { exists: true, data: 1, version: 1 };
    const opened: string[] = [];
    const followers = new DocFollowers({
      base: "https://a",
      read: async () => answer,
      openStream: (url) => {
        opened.push(url);
        return s.fake;
      },
      pollMilliseconds: 60_000,
    });
    const seen: DocSnapshot[] = [];
    const onNext = (snapshot: DocSnapshot) => seen.push(snapshot);
    followers.add("p", onNext);
    followers.saw("p", 1);
    expect(opened).toEqual(["https://a/api/stream"]);
    s.emit("sidebar-doc", { path: "p", version: 1 });
    answer = { exists: true, data: 2, version: 2 };
    s.emit("sidebar-doc", { path: "p", version: 2 });
    s.emit("sidebar-doc", "not an event");
    await tick();
    expect(seen.map((x) => x.data())).toEqual([2]);
    expect(followers.has("p", onNext)).toBe(true);
    followers.remove("p", onNext);
    expect(followers.has("p", onNext)).toBe(false);
    expect(s.closed()).toBe(true);
  });

  it("keeps quiet when a read fails, and reads again on the next refresh", async () => {
    let fail = true;
    const followers = new DocFollowers({
      base: "https://a",
      read: async () => {
        // biome-ignore lint/style/useThrowOnlyError: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts), and this test copies it
        if (fail) throw { code: "server_unavailable" };
        return { exists: true, data: "x", version: 3 };
      },
      openStream: () => null,
      pollMilliseconds: 60_000,
    });
    const seen: unknown[] = [];
    const onNext = (snapshot: DocSnapshot) => seen.push(snapshot.data());
    followers.add("p", onNext);
    await followers.refresh("p");
    fail = false;
    followers.refreshAll();
    await tick();
    expect(seen).toEqual(["x"]);
    followers.remove("p", onNext);
  });

  it("reads nothing for a path no one follows", async () => {
    let reads = 0;
    const followers = new DocFollowers({
      base: "https://a",
      read: async () => {
        reads++;
        return { exists: false, data: null, version: 0 };
      },
      openStream: () => null,
      pollMilliseconds: 60_000,
    });
    await followers.refresh("p");
    expect(reads).toBe(0);
  });
});
