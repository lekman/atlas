import { describe, expect, it } from "bun:test";
import { DISMISS_CHOICE } from "@atlas/ui/sidebar";

import { agent, blocked } from "./tests/agents";
import { defineSidebarConfig, fakeRuntime, probe } from "./tests/probe";
import { stubCommander } from "./tests/stubs";

defineSidebarConfig();
const { useBeam } = await import("./useBeam");

const config = {
  operator: "Alex",
  clients: [{ key: "kestrel", name: "Kestrel Freight", slot: 1 }],
  trackers: [],
};

describe("useBeam", () => {
  it("holds the Herdr terminals that wait before the waiting asks have answered", () => {
    const { runtime } = fakeRuntime();
    const beam = probe(() =>
      useBeam(
        { runtime, config, commander: stubCommander() },
        [agent("ops-desk", { herdr: [blocked] })],
        () => undefined,
      ),
    );
    expect(beam.rows?.map((r) => r.item.herdr?.address)).toEqual(["server/t2"]);
    expect(beam.unanswered).toBe(1);
    expect(beam.row).toBeNull();
    expect(beam.operator).toBe("Alex");
    expect(beam.notes).toEqual([]);
    // The waiting asks have not answered, so an ask missing here may only be late.
    expect(beam.complete).toBe(false);
  });

  it("has nothing to show while nothing has answered", () => {
    const { runtime } = fakeRuntime();
    const beam = probe(() =>
      useBeam(
        { runtime, config, commander: stubCommander() },
        null,
        () => undefined,
      ),
    );
    expect(beam.rows).toBeNull();
    expect(beam.unanswered).toBe(0);
    expect(beam.complete).toBe(false);
  });

  it("says an ask was answered or dismissed once the answer went out, not when it failed", () => {
    const { runtime } = fakeRuntime();
    const answer = (state: "received" | "failed", choice: string) => ({
      id: "r1",
      ref: "ask:question:q1",
      action: "answer" as const,
      state,
      requestedAt: "2026-10-19T08:00:00Z",
      answer: { choice },
    });
    const item = { kind: "question" as const, id: "q1" };
    const asked = (state: "received" | "failed", choice: string) =>
      probe(() =>
        useBeam(
          {
            runtime,
            config,
            commander: stubCommander({
              "ask:question:q1": answer(state, choice),
            }),
          },
          null,
          () => undefined,
        ),
      ).isAnswered(item);
    expect(asked("received", "Thursday")).toBe("Answered");
    expect(asked("received", DISMISS_CHOICE)).toBe("Dismissed");
    expect(asked("failed", "Thursday")).toBeNull();
  });
});
