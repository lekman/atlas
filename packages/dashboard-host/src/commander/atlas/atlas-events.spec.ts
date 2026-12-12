import { describe, expect, test } from "bun:test";
import { FakeClock } from "../tests/commander-fakes";
import { AtlasEvents } from "./atlas-events";

const row = (sequence: unknown, kind: string) => ({
  sequence,
  receivedAt: "2026-10-19T09:00:00Z",
  event: { type: kind },
});

describe("EventsTest", () => {
  test("answers with the events the map draws and where to ask next", async () => {
    const events = new AtlasEvents(
      async () => [
        row(5, "agent-message"),
        row(6, "dispatch"),
        row(7, "external"),
      ],
      new FakeClock(),
    );
    const got = await events.events({ after: 4 });
    expect(got.events.map((r) => r.sequence)).toEqual([5, 7]);
    expect(got.last).toBe(7);
  });

  test("waits for new events then answers", async () => {
    const clock = new FakeClock();
    const answers = [[], [], [row(9, "status-change")]];
    const asked: string[] = [];
    const events = new AtlasEvents(async (path) => {
      asked.push(path);
      return answers.shift();
    }, clock);
    const got = await events.events({ after: 8, wait: 10 });
    expect(asked[0]).toBe("/api/events?after=8");
    expect(got).toEqual({ events: [row(9, "status-change")], last: 9 });
    expect(clock.ticks).toBe(2.0);
  });

  test("answers nothing new once the wait runs out", async () => {
    const clock = new FakeClock();
    const got = await new AtlasEvents(async () => [], clock).events({
      after: 3,
      wait: 3,
    });
    expect(got).toEqual({ events: [], last: 3 });
  });

  test("refuses a missing or negative sequence", async () => {
    for (const bad of [{}, { after: -1 }, { after: "4" }, { after: true }])
      await expect(
        new AtlasEvents(async () => [], new FakeClock()).events(bad),
      ).rejects.toThrow(
        "after must be the sequence the map started from, or the last answer's last",
      );
  });

  test("waits 25 seconds at most, and a wait of true is one second, as Python counts it", async () => {
    const long = new FakeClock();
    await new AtlasEvents(async () => [], long).events({ after: 1, wait: 600 });
    expect(long.ticks).toBe(25);
    const truth = new FakeClock();
    await new AtlasEvents(async () => [], truth).events({
      after: 1,
      wait: true,
    });
    expect(truth.ticks).toBe(1);
  });

  test("keeps the last 50 drawn events, and skips rows with no whole sequence", async () => {
    const rows = [
      ...Array.from({ length: 60 }, (_, i) => row(i + 10, "external")),
      row(1.5, "external"),
      "not a row",
    ];
    const got = await new AtlasEvents(async () => rows, new FakeClock()).events(
      { after: 9 },
    );
    expect(got.events).toHaveLength(50);
    expect(got.events[0]?.sequence).toBe(20);
    expect(got.last).toBe(69);
  });
});
