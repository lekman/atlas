// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json

import { beforeEach, describe, expect, test } from "bun:test";
import type { AtlasEvent } from "@atlas/core";
import { sampleDataset, sampleScript } from "@atlas/fixtures";

import { type Api, createApi, sequenceHeader } from "./api";
import { type AtlasDatabase, openDatabase } from "./database";
import { noGithubSource } from "./github-reader";
import { noSessionSource } from "./session-source";
import { appendEvent, listEvents, readDataset, seedDataset } from "./store";

const scriptedEvents = sampleScript.filter(
  (step): step is AtlasEvent => step.type !== "reset",
);
function firstOf<Type extends AtlasEvent["type"]>(type: Type) {
  const found = scriptedEvents.find((event) => event.type === type);
  if (!found) throw new Error(`the scripted day has no ${type} event`);
  return found as Extract<AtlasEvent, { type: Type }>;
}
const statusChange = firstOf("status-change");
const answer = firstOf("question-answered");
const launch = firstOf("agent-launched");

let database: AtlasDatabase;

beforeEach(() => {
  database = openDatabase(":memory:");
  seedDataset(database, sampleDataset);
});

describe("the API", () => {
  let api: Api;
  const call = async (path: string, init?: RequestInit) => {
    const response = await api.handle(
      new Request(`http://atlas.test${path}`, init),
    );
    if (!response) throw new Error(`no response for ${path}`);
    return response;
  };
  const post = (body: unknown, contentType = "application/json") =>
    call("/api/events", {
      method: "POST",
      headers: { "content-type": contentType },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });

  beforeEach(() => {
    api = createApi({ database, version: "0.0.0-test" });
  });

  test("answers health with its version", async () => {
    const response = await call("/api/health");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: "ok",
      version: "0.0.0-test",
      github: noGithubSource,
      sessions: noSessionSource,
      herdr: { enabled: false },
      tasks: {
        source: "none",
        clients: 0,
        items: 0,
        skipped: 0,
        lastRefresh: null,
        ok: true,
        dangling: 0,
        ambiguousClaims: 0,
        unknownClaimers: 0,
      },
      backup: { enabled: false },
    });
  });

  test("serves the dataset with the last event it includes", async () => {
    const response = await call("/api/dataset");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get(sequenceHeader)).toBe("0");
    expect(await response.json()).toEqual(sampleDataset);
    const stored = appendEvent(database, statusChange);
    const after = await call("/api/dataset");
    expect(after.headers.get(sequenceHeader)).toBe(String(stored.sequence));
    const dataset = (await after.json()) as typeof sampleDataset;
    expect(
      dataset.agents.find((agent) => agent.id === statusChange.agentId)?.status,
    ).toBe(statusChange.to);
  });

  test("leaves paths outside /api/ to the caller", async () => {
    expect(
      await api.handle(new Request("http://atlas.test/index.html")),
    ).toBeUndefined();
  });

  test("an unknown API route is a 404", async () => {
    expect((await call("/api/nothing")).status).toBe(404);
    expect((await call("/api/dataset", { method: "DELETE" })).status).toBe(404);
  });

  test("a posted event is stored, applied and listed", async () => {
    const response = await post(statusChange);
    expect(response.status).toBe(201);
    const stored = await response.json();
    expect(stored.event).toEqual(statusChange);
    const listed = await (await call("/api/events?after=0")).json();
    expect(listed).toEqual([stored]);
    const dataset = readDataset(database);
    expect(
      dataset.agents.find((agent) => agent.id === statusChange.agentId)?.status,
    ).toBe(statusChange.to);
  });

  test("refuses an event that is not JSON by content type", async () => {
    expect((await post(statusChange, "text/plain")).status).toBe(415);
    expect(listEvents(database)).toHaveLength(0);
  });

  test("refuses a body that is not JSON, or not an event", async () => {
    expect((await post("{not json")).status).toBe(400);
    expect((await post({ type: "status-change" })).status).toBe(400);
  });

  test("refuses an event that is too large", async () => {
    const response = await post({
      ...statusChange,
      text: "x".repeat(70 * 1024),
    });
    expect(response.status).toBe(413);
  });

  test("a missing record is a 404 and a second answer a 409", async () => {
    expect((await post({ ...statusChange, agentId: "nobody" })).status).toBe(
      404,
    );
    expect((await post(answer)).status).toBe(201);
    expect((await post(answer)).status).toBe(409);
  });

  test("a launch from a missing parent is a 404, and a taken id a 409", async () => {
    expect((await post({ ...launch, parentId: "nobody" })).status).toBe(404);
    expect((await post(launch)).status).toBe(201);
    expect((await post(launch)).status).toBe(409);
    expect(
      (await post({ type: "agent-returned", agentId: "schema", text: "No" }))
        .status,
    ).toBe(409);
  });

  test("refuses a sequence that is not a number", async () => {
    expect((await call("/api/events?after=first")).status).toBe(400);
  });

  test("a page opening the stream names the last event it has in ?after=", async () => {
    const first = appendEvent(database, scriptedEvents[0]);
    const second = appendEvent(database, scriptedEvents[1]);
    const controller = new AbortController();
    const response = await call(`/api/stream?after=${first.sequence}`, {
      signal: controller.signal,
    });
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let text = "";
    while (!text.includes(": connected")) {
      const { value, done } = await reader.read();
      if (done) break;
      text += decoder.decode(value);
    }
    expect(text).toStartWith(`id: ${second.sequence}\n`);
    expect(text).not.toContain(`id: ${first.sequence}\n`);
    controller.abort();
  });

  test("streams each new event, and what a reconnecting reader missed", async () => {
    const missed = appendEvent(database, scriptedEvents[0]);
    const controller = new AbortController();
    const response = await call("/api/stream", {
      headers: { "last-event-id": "0" },
      signal: controller.signal,
    });
    expect(response.headers.get("content-type")).toStartWith(
      "text/event-stream",
    );
    expect(api.listeners()).toBe(1);
    const posted = await post(statusChange);
    expect(posted.status).toBe(201);
    const live = (await posted.json()).sequence as number;
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let text = "";
    while (!text.includes(`id: ${live}\n`)) {
      const { value, done } = await reader.read();
      if (done) break;
      text += decoder.decode(value);
    }
    expect(text).toStartWith(`id: ${missed.sequence}\n`);
    expect(text).toContain(": connected");
    expect(text).toContain(`id: ${live}\n`);
    controller.abort();
    expect(api.listeners()).toBe(0);
  });
});

describe("the build", () => {
  test("is in health and is the first thing a stream sends", async () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    const api = createApi({
      database,
      version: "0.0.0-test",
      build: "0.0.0-test-abc",
    });
    const health = await (await api.handle(
      new Request("http://atlas.test/api/health"),
    ))!.json();
    expect(health.build).toBe("0.0.0-test-abc");
    const controller = new AbortController();
    const response = await api.handle(
      new Request("http://atlas.test/api/stream", {
        signal: controller.signal,
      }),
    );
    const reader = response!.body!.getReader();
    const decoder = new TextDecoder();
    let text = "";
    while (!text.includes(": connected")) {
      const { value, done } = await reader.read();
      if (done) break;
      text += decoder.decode(value);
    }
    expect(text).toStartWith(
      'event: build\ndata: {"build":"0.0.0-test-abc"}\n\n',
    );
    controller.abort();
  });
});
