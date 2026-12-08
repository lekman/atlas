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
    followers.first("p", onNext, answer);
    expect(opened).toEqual(["https://a/api/stream"]);
    s.emit("sidebar-doc", { path: "p", version: 1 });
    answer = { exists: true, data: 2, version: 2 };
    s.emit("sidebar-doc", { path: "p", version: 2 });
    s.emit("sidebar-doc", "not an event");
    await tick();
    expect(seen.map((x) => x.data())).toEqual([1, 2]);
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

  it("drops an older read after a change event, and takes any other version on a poll", async () => {
    const followers = new DocFollowers({
      base: "https://a",
      read: async () => ({ exists: true, data: "old", version: 2 }),
      openStream: () => null,
      pollMilliseconds: 60_000,
    });
    const seen: unknown[] = [];
    const onNext = (snapshot: DocSnapshot) => seen.push(snapshot.data());
    followers.add("p", onNext);
    followers.first("p", onNext, { exists: true, data: "new", version: 3 });
    await followers.refresh("p", 4);
    expect(seen).toEqual(["new"]);
    // A replaced store starts its versions again; a poll recovers from it.
    await followers.refresh("p");
    followers.remove("p", onNext);
    expect(seen).toEqual(["new", "old"]);
  });

  it("gives each new follower one first report, whatever order the reads answer in", () => {
    const followers = new DocFollowers({
      base: "https://a",
      read: async () => ({ exists: false, data: null, version: 0 }),
      openStream: () => null,
      pollMilliseconds: 60_000,
    });
    const told: string[] = [];
    const named = (name: string) => (s: DocSnapshot) =>
      told.push(`${name} ${s.data()}`);
    const [a, b, c] = [named("a"), named("b"), named("c")];
    const at = (version: number) => ({
      exists: true,
      data: `v${version}`,
      version,
    });
    followers.add("p", a);
    followers.add("p", b);
    followers.first("p", a, at(2));
    followers.first("p", b, at(1));
    followers.add("p", c);
    followers.first("p", c, at(1));
    followers.first("p", c, at(3));
    followers.remove("p", a);
    followers.first("p", a, at(4));
    followers.remove("p", b);
    followers.remove("p", c);
    followers.add("p", a);
    followers.first("p", a, at(1));
    followers.remove("p", a);
    expect(told).toEqual([
      "a v2",
      "b v2",
      "c v2",
      "c v3",
      "a v3",
      "b v3",
      "a v1",
    ]);
  });
});
