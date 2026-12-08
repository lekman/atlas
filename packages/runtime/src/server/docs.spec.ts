import { describe, expect, it } from "bun:test";

import type { DocSnapshot } from "../types";
import { ServerDocs } from "./docs";
import { DocFollowers } from "./follow";
import type { ServerRequest } from "./types";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A request stand-in that keeps one document per path. */
function store() {
  const docs = new Map<string, { data: unknown; version: number }>();
  const request: ServerRequest = async (method, route, body) => {
    const path = new URL(route, "https://a").searchParams.get("path") ?? "";
    const now = docs.get(path);
    if (method === "GET")
      return now
        ? { exists: true, data: now.data, version: now.version }
        : { exists: false };
    const version = (now?.version ?? 0) + 1;
    docs.set(path, { data: method === "PUT" ? body : null, version });
    return { version };
  };
  return { docs, request };
}

const followersFor = (request: ServerRequest) =>
  new DocFollowers({
    base: "https://a",
    read: (path) => ServerDocs.read(request, path),
    openStream: () => null,
    pollMilliseconds: 60_000,
  });

describe("ServerDocs", () => {
  it("builds the route and hands out copies in snapshots", () => {
    expect(ServerDocs.route("board/a b")).toBe(
      "/api/sidebar/doc?path=board%2Fa%20b",
    );
    const data = { n: 1 };
    const snapshot = ServerDocs.snapshot("p", true, data);
    data.n = 2;
    expect(snapshot).toMatchObject({ id: "p", exists: true });
    expect(snapshot.data()).toEqual({ n: 1 });
    expect(ServerDocs.snapshot("p", false, data).data()).toBeNull();
  });

  it("reads a missing field as absent or version 0", async () => {
    expect(await ServerDocs.read(async () => ({}), "p")).toEqual({
      exists: false,
      data: null,
      version: 0,
    });
  });

  it("writes, reads and deletes, and tells followers of each write", async () => {
    const { request } = store();
    const followers = followersFor(request);
    const db = ServerDocs.create(request, followers);
    const seen: DocSnapshot[] = [];
    const stop = db.doc("p").onSnapshot((s) => seen.push(s));
    await tick();
    await db.doc("p").set({ n: 1 });
    expect((await db.doc("p").get()).data()).toEqual({ n: 1 });
    await db.doc("p").delete();
    stop();
    expect(seen.map((s) => s.exists)).toEqual([false, true, false]);
  });

  it("passes a failed first read to the subscriber, unless it stopped", async () => {
    const failing: ServerRequest = async () => {
      // biome-ignore lint/style/useThrowOnlyError: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts), and this test copies it
      throw { code: "server_unavailable" };
    };
    const db = ServerDocs.create(failing, followersFor(failing));
    const errors: unknown[] = [];
    const stop = db.doc("p").onSnapshot(
      () => undefined,
      (e) => errors.push(e),
    );
    db.doc("q").onSnapshot(
      () => undefined,
      (e) => errors.push(e),
    )();
    await tick();
    stop();
    expect(errors).toEqual([{ code: "server_unavailable" }]);
  });

  it("tells followers the value as sent, even when the caller changes it during the write", async () => {
    const { request } = store();
    const db = ServerDocs.create(request, followersFor(request));
    const seen: unknown[] = [];
    const stop = db.doc("p").onSnapshot((s) => seen.push(s.data()));
    await tick();
    const data = { n: 1 };
    const writing = db.doc("p").set(data);
    data.n = 2;
    await writing;
    stop();
    expect(seen).toEqual([null, { n: 1 }]);
  });
});
