import { describe, expect, spyOn, test } from "bun:test";

import { openDatabase } from "./database";
import { createDeliveryScheduler } from "./question-scheduler";

describe("delivery scheduler", () => {
  test("a pass over an empty database sends nothing and does not reject", async () => {
    const lines: string[] = [];
    const scheduler = createDeliveryScheduler({
      database: openDatabase(":memory:"),
      record: () => undefined,
      log: (line) => lines.push(line),
    });
    await scheduler.deliver();
    expect(lines).toEqual([]);
  });

  test("a failing pass is logged, not thrown", async () => {
    const lines: string[] = [];
    const database = openDatabase(":memory:");
    database.$client.close();
    const scheduler = createDeliveryScheduler({
      database,
      record: () => undefined,
      log: (line) => lines.push(line),
    });
    await scheduler.deliver();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("question delivery failed");
  });

  test("stop clears the timer, and start twice keeps one", () => {
    const scheduler = createDeliveryScheduler({
      database: openDatabase(":memory:"),
      record: () => undefined,
      log: () => undefined,
    });
    const set = spyOn(globalThis, "setInterval");
    const clear = spyOn(globalThis, "clearInterval");
    try {
      scheduler.start(3600);
      scheduler.start(3600);
      expect(set).toHaveBeenCalledTimes(1);
      const timer = set.mock.results[0]?.value;
      scheduler.stop();
      expect(clear).toHaveBeenCalledTimes(1);
      expect(clear).toHaveBeenCalledWith(timer);
    } finally {
      scheduler.stop();
      set.mockRestore();
      clear.mockRestore();
    }
  });
});
