import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { statusChange } from "../tests/live-harness";
import { eventHistory } from "./live-history";

describe("eventHistory", () => {
  test("lays the events after a snapshot over it", () => {
    const history = eventHistory(() => undefined);
    history.add(1, statusChange);
    const dataset = history.catchUp({ dataset: sampleDataset, sequence: 0 });
    expect(
      dataset?.agents.find((agent) => agent.id === "test-runner")?.status,
    ).toBe("running");
  });

  test("asks for one reload, then only warns, for a stale snapshot", () => {
    const problems: string[] = [];
    let reloads = 0;
    const history = eventHistory(
      (message) => problems.push(message),
      () => reloads++,
    );
    for (let sequence = 1; sequence <= 201; sequence++)
      history.add(sequence, statusChange);
    const stale = { dataset: sampleDataset, sequence: 0 };
    expect(history.catchUp(stale)).toBeUndefined();
    expect(reloads).toBe(1);
    expect(history.catchUp(stale)).toBeUndefined();
    expect(reloads).toBe(1);
    expect(problems).toHaveLength(1);
  });
});
