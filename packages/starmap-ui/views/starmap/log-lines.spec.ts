import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import { LOG_LINES, LogLines } from "./log-lines";

const [a, b] = sampleDataset.agents;
const at = new Date(2026, 9, 19, 9, 42).toISOString();

describe("LogLines", () => {
  it("words messages, outside events and a ship's changes, with the agents' names and the time", () => {
    const lines = LogLines.of(
      [
        {
          sequence: 1,
          receivedAt: at,
          event: {
            type: "agent-message",
            from: a!.id,
            to: b!.id,
            text: "Ready for review",
          },
        },
        {
          sequence: 2,
          receivedAt: at,
          event: {
            type: "external",
            source: "github",
            recordId: "x",
            text: "Checks passed",
          },
        },
        {
          sequence: 3,
          receivedAt: at,
          event: {
            type: "status-change",
            agentId: a!.id,
            to: "waiting",
            text: "Needs a decision",
          },
        },
      ],
      sampleDataset,
    );
    expect(lines).toEqual([
      {
        key: "1",
        time: "09:42",
        who: `${a!.name} → ${b!.name}`,
        text: "Ready for review",
        kind: "beam",
      },
      {
        key: "2",
        time: "09:42",
        who: "github",
        text: "Checks passed",
        kind: "outside",
      },
      {
        key: "3",
        time: "09:42",
        who: a!.name,
        text: "Needs a decision",
        kind: "ship",
      },
    ]);
  });

  it("keeps the last ten, and leaves unknown times and ids as they are", () => {
    const many = Array.from({ length: 14 }, (_, i) => ({
      sequence: i,
      receivedAt: "not a time",
      event: {
        type: "agent-returned" as const,
        agentId: "someone",
        text: `Done ${i}`,
      },
    }));
    const lines = LogLines.of(many, sampleDataset);
    expect(lines).toHaveLength(LOG_LINES);
    expect(lines[0]).toMatchObject({ key: "4", time: "", who: "someone" });
  });
});
