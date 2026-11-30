import type { Dataset } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";
import { describe, expect, test } from "bun:test";

import { MergeRecords } from "./merge-records";
import { mapTaskRows } from "./rows/map-task-rows";
import { clientRow, itemRow, taskRows } from "./test/invented-rows";

const base: Dataset = sampleDataset;

describe("MergeRecords", () => {
  test("the source's client replaces SQLite's, and the SQLite home stays home", () => {
    const tasks = mapTaskRows(
      taskRows({
        clients: [
          clientRow({ name: "Kestrel Freight Holdings", home: true }),
          clientRow({ id: "orchard", name: "Orchard Works" }),
        ],
      }),
    );
    const clients = MergeRecords.clients(base, tasks);
    expect(clients.find((c) => c.id === "kestrel")).toMatchObject({
      name: "Kestrel Freight Holdings",
    });
    expect(clients.find((c) => c.id === "kestrel")?.home).toBeUndefined();
    expect(clients.find((c) => c.id === "ashgrove")?.home).toBe(true);
    expect(clients.at(-1)?.id).toBe("orchard");
  });

  test("the source's items replace SQLite's for its clients; an id SQLite keeps is left out", () => {
    const tasks = mapTaskRows(
      taskRows({
        items: [
          itemRow({ requirement_id: "no-such-requirement" }),
          itemRow({ id: "cut-over" }),
        ],
      }),
    );
    const count = { dangling: 0 };
    const { items } = MergeRecords.work(base, tasks, count);
    const kestrel = items.filter((item) => item.clientId === "kestrel");
    expect(kestrel.map((item) => item.id)).toEqual(["webhooks"]);
    expect(kestrel[0]?.requirementId).toBeUndefined();
    expect(items.some((item) => item.id === "cut-over")).toBe(true);
    expect(count.dangling).toBe(2);
  });

  test("a question whose work is gone is left out; a decision loses what it decides", () => {
    const count = { dangling: 0 };
    const workIds = new Set(["cut-over"]);
    const { questions, decisions } = MergeRecords.references(
      base,
      workIds,
      count,
    );
    expect(questions.every((question) => workIds.has(question.blocks))).toBe(
      true,
    );
    expect(
      decisions.every(
        (decision) =>
          decision.decides === undefined || workIds.has(decision.decides),
      ),
    ).toBe(true);
    expect(count.dangling).toBeGreaterThan(0);
  });
});
