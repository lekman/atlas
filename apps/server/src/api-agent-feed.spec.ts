import { sampleDataset } from "@atlas/fixtures";
import { beforeEach, describe, expect, test } from "bun:test";

import { createQuestionService, type QuestionService } from "./agent-questions";
import { agentFeed, agentFeedPath } from "./api-agent-feed";
import { everything } from "./api-questions";
import { openDatabase, type AtlasDatabase } from "./database";
import { appendEvent, seedDataset } from "./store";

let database: AtlasDatabase;
let questions: QuestionService;

beforeEach(() => {
  database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
  questions = createQuestionService({
    database,
    record: (event) => appendEvent(database, event),
  });
});

const status = (text: string) =>
  appendEvent(database, {
    type: "status-change",
    agentId: "release",
    to: "waiting",
    text,
  });

describe("agentFeed", () => {
  test("the path names one agent", () => {
    expect(agentFeedPath.exec("/api/agents/release/feed")?.[1]).toBe("release");
    expect(agentFeedPath.exec("/api/agents/Release/feed")).toBeNull();
  });

  test("an agent Atlas does not know has an empty feed", () => {
    expect(agentFeed(database, questions, "nobody")).toEqual({
      agentId: "nobody",
      items: [],
    });
  });

  test("holds the agent's own reports and questions, not automatic notes", () => {
    status("Session idle");
    status("Usage limit reached until 14:00");
    status("Waiting for the release window");
    questions.ask(
      {
        session: { address: "release", account: "ultra-a", host: "studio" },
        clientId: "halcyon",
        questions: [
          {
            question: "Ship the release today?",
            options: [{ label: "Yes" }, { label: "No" }],
          },
        ],
      },
      sampleDataset,
      everything,
    );
    const { items } = agentFeed(database, questions, "release");
    expect(items.map((item) => item.kind).sort()).toEqual([
      "question",
      "status",
    ]);
    expect(items.find((item) => item.kind === "status")?.text).toBe(
      "Waiting for the release window",
    );
  });
});
