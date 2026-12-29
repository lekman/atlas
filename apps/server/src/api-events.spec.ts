import { beforeEach, describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { eventsAfter, itemLog, itemLogPath, postEvent } from "./api-events";
import { type AtlasDatabase, openDatabase } from "./database";
import { appendEvent, listEvents, seedDataset } from "./store";
import { noTaskSource, type TaskCache } from "./task-cache";

const statusChange = {
  type: "status-change",
  agentId: "release",
  to: "waiting",
  text: "Waiting for the release window",
} as const;

let database: AtlasDatabase;
const record = (event: Parameters<typeof appendEvent>[1]) =>
  appendEvent(database, event);

beforeEach(() => {
  database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
});

const post = (body: string, type = "application/json") =>
  new Request("http://atlas.test/api/events", {
    method: "POST",
    headers: { "content-type": type },
    body,
  });

/** A task cache whose item log answers with `read`. */
const tasksReading = (read: TaskCache["readItemLog"]): TaskCache => ({
  current: () => undefined,
  refresh: async () => false,
  readItemLog: read,
  subscribe: () => () => undefined,
  health: () => noTaskSource,
  start: () => undefined,
  stop: () => undefined,
});

describe("eventsAfter", () => {
  test("lists the log after a sequence, and refuses one that is not a number", async () => {
    appendEvent(database, statusChange);
    const listed = eventsAfter(
      database,
      new URL("http://atlas.test/api/events"),
    );
    expect(await listed.json()).toHaveLength(1);
    const refused = eventsAfter(
      database,
      new URL("http://atlas.test/api/events?after=first"),
    );
    expect(refused.status).toBe(400);
  });
});

describe("postEvent", () => {
  test("S4: decisions cannot take an agent ID", async () => {
    const event = {
      type: "question-answered",
      questionId: "day-rate",
      answer: "Yes",
      decision: { ...sampleDataset.decisions[0], id: "invoices" },
    };
    expect((await postEvent(post(JSON.stringify(event)), record)).status).toBe(
      409,
    );
    expect(listEvents(database)).toHaveLength(0);
  });

  test("S4: vessels cannot take a client or account ID", async () => {
    for (const agentId of ["halcyon", "claude-personal"]) {
      const event = {
        type: "agent-launched",
        parentId: "invoices",
        agentId,
        name: "Probe",
        text: "Checking",
      };
      const response = await postEvent(post(JSON.stringify(event)), record);
      expect(response.status).toBe(409);
    }
    expect(listEvents(database)).toHaveLength(0);
  });

  test("stores an event and answers 201", async () => {
    const response = await postEvent(
      post(JSON.stringify(statusChange)),
      record,
    );
    expect(response.status).toBe(201);
    expect(listEvents(database)).toHaveLength(1);
  });

  test("refuses another content type, a body that is not JSON, and a bad event", async () => {
    const status = async (request: Request) =>
      (await postEvent(request, record)).status;
    expect(await status(post("{}", "text/plain"))).toBe(415);
    expect(await status(post("{not json"))).toBe(400);
    expect(await status(post('{"type":"status-change"}'))).toBe(400);
    expect(
      await status(
        post(JSON.stringify({ ...statusChange, agentId: "nobody" })),
      ),
    ).toBe(404);
    expect(listEvents(database)).toHaveLength(0);
  });
});

describe("itemLog", () => {
  test("the path names one item", () => {
    expect(itemLogPath.exec("/api/items/cut-over/log")?.[1]).toBe("cut-over");
  });

  test("refuses an id that is not an identifier", async () => {
    expect((await itemLog("%E0%A4%A")).status).toBe(400);
    expect((await itemLog("Not%20an%20id")).status).toBe(400);
  });

  test("is empty without a task source", async () => {
    expect(await (await itemLog("cut-over")).json()).toEqual({ entries: [] });
  });

  test("is a 503 when the task database does not answer", async () => {
    const tasks = tasksReading(async () => {
      throw new Error("connection refused");
    });
    expect((await itemLog("cut-over", tasks)).status).toBe(503);
  });
});
