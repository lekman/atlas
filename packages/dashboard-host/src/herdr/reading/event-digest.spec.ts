// biome-ignore-all lint/correctness/noUnsafeOptionalChaining: baseline in architecture.json
import { describe, expect, test } from "bun:test";
import { EventDigest } from "./event-digest";
import type { JsonObject } from "./python-value";

// Ported from test_herdr.py Events.
describe("Events", () => {
  test("snapshot then changes", () => {
    const seen = new Map<string, JsonObject>();
    EventDigest.applyEvent(
      {
        seq: 1,
        terminals: [
          { address: "t6", state: "live", status: { state: "idle" } },
        ],
      },
      seen,
    );
    const before = EventDigest.statusDigest([...seen.values()]);
    EventDigest.applyEvent(
      {
        method: "event",
        params: {
          terminal: "t6",
          type: "status",
          data: { status: { state: "blocked", msg: "answer: Go? (Yes · No)" } },
        },
      },
      seen,
    );
    const after = EventDigest.statusDigest([...seen.values()]);
    expect(before).not.toEqual(after);
    expect((seen.get("t6")?.status as JsonObject).state).toBe("blocked");
  });

  test("a working message is not a change", () => {
    const one = EventDigest.statusDigest([
      { address: "t1", state: "live", status: { state: "working", msg: "a" } },
    ]);
    const two = EventDigest.statusDigest([
      { address: "t1", state: "live", status: { state: "working", msg: "b" } },
    ]);
    expect(one).toEqual(two);
  });

  test("other lines are ignored", () => {
    expect(EventDigest.applyEvent({ method: "hello" }, new Map())).toBe(false);
  });

  // Not in the Python tests.
  test("the order of terminals does not change the digest", () => {
    const a = { address: "a", state: "live" };
    const b = { address: "b", state: "gone" };
    expect(EventDigest.statusDigest([a, b, "x"])).toEqual(
      EventDigest.statusDigest([b, a]),
    );
  });

  test("a snapshot replaces what was seen, and a change adds a terminal it has not seen", () => {
    const seen = new Map<string, JsonObject>([["old", { address: "old" }]]);
    EventDigest.applyEvent(
      { terminals: [{ address: "t1" }, { address: "" }, "x"] },
      seen,
    );
    expect([...seen.keys()]).toEqual(["t1"]);
    EventDigest.applyEvent(
      {
        method: "event",
        params: { terminal: "t2", type: "state", data: { state: "live" } },
      },
      seen,
    );
    expect(seen.get("t2")).toEqual({ address: "t2", state: "live" });
  });

  test("a turn event does not change the state, and a change needs a terminal", () => {
    const seen = new Map<string, JsonObject>();
    expect(
      EventDigest.applyEvent(
        {
          method: "event",
          params: { terminal: "t1", type: "turn", data: { state: "x" } },
        },
        seen,
      ),
    ).toBe(true);
    expect(seen.get("t1")).toEqual({ address: "t1" });
    expect(
      EventDigest.applyEvent(
        { method: "event", params: { type: "state" } },
        seen,
      ),
    ).toBe(false);
    expect(
      EventDigest.applyEvent(
        { method: "other", params: { terminal: "t1" } },
        seen,
      ),
    ).toBe(false);
  });
});
