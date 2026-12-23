import { describe, expect, it } from "bun:test";

import { DetailChoice, type DetailOpen } from "./detail-choice";

const nothing: DetailOpen = {
  section: "missions",
  triage: false,
  shield: false,
  agent: false,
  task: false,
};

describe("DetailChoice", () => {
  it("shows the triage pane before the task in Missions", () => {
    expect(DetailChoice.of({ ...nothing, triage: true, task: true })).toBe(
      "triage",
    );
    expect(DetailChoice.of({ ...nothing, task: true })).toBe("task");
  });

  it("shows each section's own row, and only in its section", () => {
    expect(
      DetailChoice.of({ ...nothing, section: "shields", shield: true }),
    ).toBe("shield");
    expect(
      DetailChoice.of({ ...nothing, section: "agents", agent: true }),
    ).toBe("agent");
    expect(
      DetailChoice.of({
        ...nothing,
        section: "log",
        task: true,
        triage: true,
      }),
    ).toBeNull();
    expect(
      DetailChoice.of({ ...nothing, agent: true, shield: true }),
    ).toBeNull();
  });

  it("shows nothing when nothing is open", () => {
    expect(DetailChoice.of(nothing)).toBeNull();
    expect(DetailChoice.of({ ...nothing, section: "map" })).toBeNull();
  });
});
