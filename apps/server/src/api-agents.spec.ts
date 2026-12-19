// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json

import { beforeEach, describe, expect, test } from "bun:test";
import type { AgentQuestionInput, Dataset } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";

import { createAgentActivity } from "./agent-activity";
import { createQuestionService, type QuestionService } from "./agent-questions";
import { addressesOf, agentList, openQuestionCounts } from "./api-agents";
import { everything } from "./api-questions";
import { openDatabase } from "./database";
import { appendEvent, seedDataset } from "./store";

const askedBy = (address: string): AgentQuestionInput => ({
  session: { address, account: "ultra-a", host: "studio" },
  clientId: "halcyon",
  questions: [
    {
      question: "Ship the release today?",
      options: [{ label: "Yes" }, { label: "No" }],
    },
  ],
});

let questions: QuestionService;

beforeEach(() => {
  const database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
  questions = createQuestionService({
    database,
    record: (event) => appendEvent(database, event),
  });
});

describe("addressesOf", () => {
  test("holds the id, the name and the id without session-, as addresses", () => {
    expect(
      addressesOf({ id: "session-gaps-watch", name: "Gaps Watch" }),
    ).toEqual(new Set(["session-gaps-watch", "gaps-watch"]));
  });
});

describe("openQuestionCounts", () => {
  test("counts each agent's open questions by its addresses", () => {
    questions.ask(askedBy("release"), sampleDataset, everything);
    questions.ask(askedBy("release"), sampleDataset, everything);
    const counts = openQuestionCounts(questions, sampleDataset.agents);
    expect(counts.get("release")).toBe(2);
    expect(counts.has("schema")).toBe(false);
  });
});

describe("agentList", () => {
  test("lists every agent but vessels, with its client and open questions", () => {
    const parent = sampleDataset.agents[0]!;
    const dataset: Dataset = {
      ...sampleDataset,
      agents: [
        ...sampleDataset.agents,
        { ...parent, id: "vessel", name: "Vessel", parentId: parent.id },
      ],
    };
    questions.ask(askedBy("release"), sampleDataset, everything);
    const { agents } = agentList(dataset, {
      questions,
      activity: createAgentActivity(),
    });
    expect(agents).toHaveLength(sampleDataset.agents.length);
    expect(agents.find((agent) => agent.id === "vessel")).toBeUndefined();
    const release = agents.find((agent) => agent.id === "release");
    expect(release?.clientId).toBe("halcyon");
    expect(release?.openQuestions).toBe(1);
    expect(release).not.toHaveProperty("session");
  });
});
