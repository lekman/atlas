import { afterEach, describe, expect, test } from "bun:test";

import { pullRequest, repository } from "../tests/fixtures/github";
import {
  readerHarness,
  type ReaderHarness,
} from "../tests/fixtures/github-reader";
import {
  keyKnown,
  lastEventAt,
  pruneKeys,
  reviewRequested,
  saveCursor,
  storePullRequests,
} from "./github-reader-store";
import * as schema from "./schema";

let harness: ReaderHarness;
afterEach(() => harness.remove());

function storeEvent(
  key: string,
  event: string,
  applied: boolean,
  at = "2026-10-24T10:00:00Z",
) {
  harness.state.database
    .insert(schema.githubEvents)
    .values({
      key,
      event,
      kind: "pr",
      repository,
      number: 20,
      client: "ashgrove",
      at,
      applied,
    })
    .run();
}

describe("the cursor", () => {
  test("moves, and keeps the last key when a later save has none", () => {
    harness = readerHarness();
    saveCursor(harness.state, { inode: "1", offset: 5 }, "first");
    saveCursor(harness.state, { inode: "1", offset: 9 }, undefined);
    expect(harness.state.cursor).toEqual({ inode: "1", offset: 9 });
    expect(
      harness.state.database.select().from(schema.githubCursor).get(),
    ).toEqual({
      id: 1,
      inode: "1",
      offset: 9,
      lastKey: "first",
    });
  });
});

describe("the keys", () => {
  test("knows a key read before, and a review request by repository in any case", () => {
    harness = readerHarness();
    storeEvent("one", "review_requested", false);
    const { database } = harness.state;
    expect(keyKnown(database, "one")).toBe(true);
    expect(keyKnown(database, "two")).toBe(false);
    expect(reviewRequested(database, repository.toUpperCase(), 20)).toBe(true);
    expect(reviewRequested(database, repository, 21)).toBe(false);
  });

  test("keeps the newest keys only", () => {
    harness = readerHarness();
    for (const key of ["a", "b", "c"]) storeEvent(key, "opened", false);
    pruneKeys(harness.state.database, 2);
    const { database } = harness.state;
    expect(["a", "b", "c"].map((key) => keyKnown(database, key))).toEqual([
      false,
      true,
      true,
    ]);
  });

  test("reports when the newest matched event happened", () => {
    harness = readerHarness();
    expect(lastEventAt(harness.state.database)).toBeNull();
    storeEvent("a", "opened", true, "2026-10-24T09:00:00Z");
    storeEvent("b", "opened", false, "2026-10-24T11:00:00Z");
    expect(lastEventAt(harness.state.database)).toBe("2026-10-24T09:00:00Z");
  });
});

describe("storePullRequests", () => {
  test("keeps the newest pull requests when one read saw them all", () => {
    harness = readerHarness({ keptKeys: 1 });
    storePullRequests(
      harness.state,
      [pullRequest({ number: 20 }), pullRequest({ number: 21 })],
      "2026-10-24T10:00:00Z",
    );
    const rows = harness.state.database
      .select()
      .from(schema.githubPullRequests)
      .all();
    expect(rows.map((row) => row.number)).toEqual([20]);
  });

  test("stores each pull request, and keeps the most recently seen", () => {
    harness = readerHarness({ keptKeys: 1 });
    storePullRequests(
      harness.state,
      [pullRequest({ number: 20 })],
      "2026-10-24T09:00:00Z",
    );
    storePullRequests(
      harness.state,
      [pullRequest({ number: 21, closes: [7] })],
      "2026-10-24T10:00:00Z",
    );
    const rows = harness.state.database
      .select()
      .from(schema.githubPullRequests)
      .all();
    expect(rows.map((row) => row.number)).toEqual([21]);
    expect(harness.state.memory.pullRequests.get(`${repository}#21`)).toEqual({
      closes: [7],
      ci: "PENDING",
    });
  });
});
