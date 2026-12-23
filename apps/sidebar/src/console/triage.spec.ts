// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";
import type { CommanderRequest, WorkItem } from "@atlas/ui/sidebar";

import { Triage } from "./triage";

const task = (ref: string, more: Partial<WorkItem> = {}): WorkItem => ({
  ref,
  title: `Kestrel task ${ref}`,
  customer: "kestrel",
  ...more,
});

const request = (more: Partial<CommanderRequest> = {}): CommanderRequest => ({
  id: "triage-1",
  ref: "triage",
  action: "triage",
  state: "done",
  requestedAt: "2026-10-19T08:00:00Z",
  suggestions: [
    { ref: "db:1", value: "high", effort: "S", why: "Unblocks the depot" },
    { ref: "db:9", value: "low", effort: "M" },
  ],
  ...more,
});

describe("Triage", () => {
  it("grades only open database tasks without a quadrant, never meetings", () => {
    const items = [
      task("db:1"),
      task("db:2", { quadrant: "Q2-schedule" }),
      task("db:3", { done: true }),
      task("db:4", { meeting: { start: "9:00", end: "9:30" } }),
      task("Dashboard.md#5"),
    ];
    expect(Triage.ungraded(items).map((t) => t.ref)).toEqual(["db:1"]);
  });

  it("shows the suggestions for tasks still ungraded, once Commander is done", () => {
    const ungraded = [task("db:1")];
    expect(Triage.rows(request(), null, ungraded)).toEqual([
      {
        task: ungraded[0]!,
        value: "high",
        effort: "S",
        why: "Unblocks the depot",
      },
    ]);
  });

  it("shows nothing while Commander works, or for a request this device saved", () => {
    const ungraded = [task("db:1")];
    expect(Triage.rows(request({ state: "received" }), null, ungraded)).toEqual(
      [],
    );
    expect(Triage.rows(request(), "triage-1", ungraded)).toEqual([]);
    expect(Triage.rows(null, null, ungraded)).toEqual([]);
  });

  it("offers to wait, to open, to send, or nothing", () => {
    const ungraded = [task("db:1")];
    const rows = Triage.rows(request(), null, ungraded);
    expect(
      Triage.state(
        request({ state: "received" }),
        [],
        ungraded,
        new Date("2026-10-19T08:05:00Z"),
      ),
    ).toBe("pending");
    expect(Triage.state(request(), rows, ungraded)).toBe("ready");
    expect(Triage.state(request(), [], ungraded)).toBe("send");
    expect(Triage.state(null, [], [])).toBe("none");
  });
});

describe("Triage that gets no answer", () => {
  const ungraded = [task("db:1")];
  const asked = request({
    state: "received",
    requestedAt: "2026-10-19T08:00:00Z",
    suggestions: [],
  });

  it("waits for ten minutes, then fails and asks again", () => {
    expect(
      Triage.state(asked, [], ungraded, new Date("2026-10-19T08:09:00Z")),
    ).toBe("pending");
    const late = Triage.state(
      asked,
      [],
      ungraded,
      new Date("2026-10-19T08:11:00Z"),
    );
    expect(late).toBe("failed");
    expect(Triage.failure(asked, late)).toContain("did not answer");
    // With nothing left to grade, a late request offers nothing to retry.
    expect(Triage.state(asked, [], [], new Date("2026-10-19T08:11:00Z"))).toBe(
      "none",
    );
  });

  it("fails on a failed request, with its reason, while tasks wait", () => {
    const failed = request({
      state: "failed",
      summary: "the bridge is down",
      suggestions: [],
    });
    expect(Triage.state(failed, [], ungraded)).toBe("failed");
    expect(Triage.failure(failed, "failed")).toContain("the bridge is down");
    expect(
      Triage.failure(request({ state: "failed", summary: " " }), "failed"),
    ).toContain("Commander gave no reason");
    expect(Triage.state(failed, [], [])).toBe("none");
    expect(Triage.failure(failed, "none")).toBeNull();
  });
});
