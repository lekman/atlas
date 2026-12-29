import { afterEach, describe, expect, test } from "bun:test";

import { matchingData, pullRequest } from "../tests/fixtures/github";
import {
  eventLine,
  type ReaderHarness,
  readerHarness,
} from "../tests/fixtures/github-reader";
import { createApiContext } from "./api-context";
import type { Dispatcher } from "./dispatcher";
import { handle, openPullRequest, readLine } from "./github-reader-lines";
import { listEvents } from "./store";

let harness: ReaderHarness;
afterEach(() => harness.remove());

describe("readLine", () => {
  test("records a matched line as a GitHub event and a signal, once", () => {
    harness = readerHarness();
    const text = eventLine("merged", 20).trim();
    expect(readLine(harness.state, text, matchingData)?.event).toBe("merged");
    expect(readLine(harness.state, text, matchingData)).toBeUndefined();
    expect(harness.recorded.map((event) => event.type)).toEqual([
      "external",
      "signal",
    ]);
    expect(harness.state.counts).toMatchObject({ signals: 1, applied: 1 });
    expect(harness.state.memory.merged.size).toBe(1);
  });

  test("S8: a failed signal never broadcasts its rolled-back task event", async () => {
    harness = readerHarness();
    const { database } = harness.state;
    const api = createApiContext({ database, version: "test" });
    harness.state.connection = { dataset: api.read, record: api.record };
    database.$client.run(`CREATE TRIGGER fail_signal BEFORE INSERT ON events
      WHEN NEW.type = 'signal' BEGIN SELECT RAISE(ABORT, 'signal failed'); END`);
    const response = api.streams.open(
      new Request("http://atlas.test/api/stream"),
    );
    try {
      expect(() =>
        readLine(harness.state, eventLine("merged", 20), matchingData),
      ).toThrow("signal failed");
    } finally {
      api.streams.closeAll();
    }
    expect(listEvents(database)).toHaveLength(0);
    expect(await response.text()).not.toContain("event: atlas");
  });

  test("records an unmatched line as a signal only", () => {
    harness = readerHarness();
    readLine(harness.state, eventLine("ci_failed", 99).trim(), matchingData);
    expect(harness.recorded.map((event) => event.type)).toEqual(["signal"]);
    expect(harness.state.counts.unmatched).toBe(1);
  });

  test("counts a refused and a skipped line, and ignores a blank one", () => {
    harness = readerHarness();
    readLine(
      harness.state,
      eventLine("ci_failed", 20, { v: 9 }).trim(),
      matchingData,
    );
    readLine(harness.state, eventLine("unheard_of", 20).trim(), matchingData);
    readLine(harness.state, "  ", matchingData);
    expect(harness.state.counts).toMatchObject({
      refused: 1,
      skipped: 1,
      signals: 0,
    });
  });
});

describe("handle", () => {
  test("hands each new signal to the dispatcher with the open pull request", () => {
    const handed: unknown[] = [];
    harness = readerHarness({
      dispatcher: {
        handle: (_signal: unknown, context: unknown) => {
          handed.push(context);
        },
      } as unknown as Dispatcher,
    });
    harness.state.registry = {
      generatedAt: "2026-10-24T10:00:00.000Z",
      intervalSeconds: 60,
      accountsStale: 0,
      items: [pullRequest({ number: 20 })],
      alerts: [],
      skipped: 0,
    };
    const happening = {
      key: "k",
      event: "opened",
      kind: "pr" as const,
      repo: "example-org/sample-app",
      number: 20,
      client: "ashgrove",
      sha: null,
      at: "2026-10-24T10:00:00.000Z",
    };
    expect(handle(harness.state, happening, matchingData)).toBe(true);
    expect(handle(harness.state, happening, matchingData)).toBe(false);
    expect(handed).toEqual([
      { pullRequest: pullRequest({ number: 20 }), reviewRequested: false },
    ]);
  });
});

describe("openPullRequest", () => {
  test("finds an open pull request in the registry, in any case", () => {
    harness = readerHarness();
    expect(
      openPullRequest(harness.state, "example-org/sample-app", 20),
    ).toBeUndefined();
    harness.state.registry = {
      generatedAt: "2026-10-24T10:00:00.000Z",
      intervalSeconds: 60,
      accountsStale: 0,
      items: [pullRequest({ number: 20 })],
      alerts: [],
      skipped: 0,
    };
    expect(
      openPullRequest(harness.state, "Example-Org/Sample-App", 20)?.number,
    ).toBe(20);
  });
});
