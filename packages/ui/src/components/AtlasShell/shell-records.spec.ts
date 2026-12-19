// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, test } from "bun:test";
import type { DetailsDocument } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";
import { worlds } from "@atlas/worlds";

import { ShellRecords } from "./shell-records";

const world = worlds.astronomer;
const item = sampleDataset.items[0]!;
const question = sampleDataset.questions[0]!;
const agent = sampleDataset.agents[0]!;

describe("ShellRecords", () => {
  test("the selected item's id, and null for any other record", () => {
    expect(ShellRecords.itemId(sampleDataset, item.id)).toBe(item.id);
    expect(ShellRecords.itemId(sampleDataset, agent.id)).toBeNull();
    expect(ShellRecords.itemId(sampleDataset, null)).toBeNull();
  });

  test("the document an item names, when it was imported", () => {
    const dataset = {
      ...sampleDataset,
      items: [{ ...item, detailsId: "doc-1" }],
    };
    const document = { id: "doc-1" } as DetailsDocument;
    expect(ShellRecords.document(dataset, item.id, [document])).toBe(document);
    expect(ShellRecords.document(dataset, item.id, [])).toBeUndefined();
    expect(
      ShellRecords.document(sampleDataset, item.id, [document]),
    ).toBeUndefined();
  });

  test("a question is flown to with the work it holds up", () => {
    expect(ShellRecords.focusWith(sampleDataset, question.id)).toEqual([
      question.blocks,
    ]);
    expect(ShellRecords.focusWith(sampleDataset, item.id)).toEqual([]);
  });

  test("answering a question makes a decision on the work it blocks", () => {
    const event = ShellRecords.answered(question);
    expect(event).toMatchObject({
      type: "question-answered",
      questionId: question.id,
      decision: {
        id: `answered-${question.id}`,
        title: question.title.replace(/\?$/, ""),
        decides: question.blocks,
        state: "made",
      },
    });
  });

  test("the log's subject names the record and its kind", () => {
    const subject = ShellRecords.subject({
      world,
      dataset: sampleDataset,
      selected: agent.id,
      entries: [],
    });
    expect(subject?.name).toBe(agent.name);
    expect(subject?.kind).toBe("probe · agent");
    expect(
      ShellRecords.subject({
        world,
        dataset: sampleDataset,
        selected: null,
        entries: [],
      }),
    ).toBeNull();
  });
});
