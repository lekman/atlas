// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
// biome-ignore-all lint/style/useImportType: baseline in architecture.json

import { describe, expect, test } from "bun:test";
import { type AtlasEvent, applyEvent } from "@atlas/core";
import { sampleDataset, sampleScript } from "@atlas/fixtures";

import { FakeStream, harness, statusChange } from "../tests/live-harness";
import { canonical, createLiveLink } from "./live-link";

describe("canonical", () => {
  test("is the same whatever order the keys were written in", () => {
    expect(canonical({ b: 1, a: { d: 2, c: [3] } })).toBe(
      canonical({ a: { c: [3], d: 2 }, b: 1 }),
    );
  });
});

function sampleAnswer() {
  const answer = sampleScript.find((step) => step.type === "question-answered");
  if (answer?.type !== "question-answered") throw new Error("no answer");
  return answer;
}

describe("the live link", () => {
  test("opens the stream after the snapshot and applies what arrives", () => {
    const { environment, streams } = harness();
    const link = createLiveLink(7, environment);
    const fired: AtlasEvent[] = [];
    const disconnect = link.subscribe((event) => fired.push(event));
    expect(streams[0]?.url).toBe("/api/stream?after=7");
    streams[0]?.send(8, statusChange);
    expect(fired).toEqual([statusChange]);
    disconnect();
    expect(streams[0]?.closed).toBe(true);
  });

  test("skips an event the model does not recognise", () => {
    const { environment, streams, problems } = harness();
    const link = createLiveLink(0, environment, (text) => problems.push(text));
    const fired: AtlasEvent[] = [];
    link.subscribe((event) => fired.push(event));
    streams[0]?.send(1, { type: "unknown" });
    expect(fired).toEqual([]);
    expect(problems).toHaveLength(1);
  });

  test("sends an event made on the page, and skips its echo", async () => {
    const { environment, streams, posts } = harness();
    const link = createLiveLink(0, environment);
    const fired: AtlasEvent[] = [];
    link.subscribe((event) => fired.push(event));
    link.report(statusChange);
    expect(posts).toEqual([
      { url: "/api/events", body: JSON.stringify(statusChange) },
    ]);
    // The server returns the event with its keys in the schema's order.
    const { text, to, agentId, type } = statusChange as Extract<
      AtlasEvent,
      { type: "status-change" }
    >;
    streams[0]?.send(1, { text, to, agentId, type });
    expect(fired).toEqual([]);
    // A second, equal event from elsewhere is not an echo.
    streams[0]?.send(2, statusChange);
    expect(fired).toEqual([statusChange]);
  });

  test("does not send back an event that came from the server", () => {
    const { environment, streams, posts } = harness();
    const link = createLiveLink(0, environment);
    link.subscribe((event) => link.report(event));
    streams[0]?.send(1, statusChange);
    expect(posts).toEqual([]);
  });

  test("C3: a refused answer reloads the authoritative question", async () => {
    const { environment } = harness(409);
    const answer = sampleAnswer();
    let shown = applyEvent(sampleDataset, answer);
    const state = () =>
      shown.questions.find((q) => q.id === answer.questionId)?.state;
    expect(state()).toBe("answered");
    const link = createLiveLink(
      0,
      environment,
      () => undefined,
      () => {
        shown = sampleDataset;
      },
    );
    link.report(answer);
    await Bun.sleep(0);
    expect(state()).toBe("open");
  });

  test("forgets a refused event, so a later equal one is applied", async () => {
    const { environment, streams, posts, problems } = harness(404);
    const link = createLiveLink(0, environment, (text) => problems.push(text));
    const fired: AtlasEvent[] = [];
    link.subscribe((event) => fired.push(event));
    link.report(statusChange);
    await Bun.sleep(0);
    expect(posts).toHaveLength(1);
    expect(problems).toEqual(["the server refused the event (404)"]);
    streams[0]?.send(1, statusChange);
    expect(fired).toEqual([statusChange]);
  });

  test("C2: a network failure does not swallow another page's answer", async () => {
    const { environment, streams } = harness();
    const answer = sampleAnswer();
    const link = createLiveLink(
      0,
      { ...environment, fetch: () => Promise.reject(new Error("offline")) },
      () => undefined,
    );
    const fired: AtlasEvent[] = [];
    const stop = link.subscribe((event) => fired.push(event));
    link.report(answer);
    await Bun.sleep(0);
    streams[0]?.send(1, answer);
    stop();
    expect(fired).toEqual([answer]);
  });

  test("a reload keeps this page's answer that the server has not echoed yet", async () => {
    const { environment } = harness();
    const answer = sampleAnswer();
    let calls = 0;
    const link = createLiveLink(
      0,
      {
        ...environment,
        // The answer's request stays in flight; the next one fails.
        fetch: () =>
          ++calls === 1
            ? new Promise<Response>(() => undefined)
            : Promise.reject(new Error("offline")),
      },
      () => undefined,
    );
    link.subscribe(() => undefined);
    link.report(answer);
    link.report(statusChange);
    await Bun.sleep(0);
    const reloaded = link.catchUp({ dataset: sampleDataset, sequence: 0 });
    expect(
      reloaded?.questions.find((question) => question.id === answer.questionId)
        ?.state,
    ).toBe("answered");
  });

  test("reports an event that did not reach the server, with the error", async () => {
    const { environment } = harness();
    const offline = new TypeError("offline");
    const problems: unknown[][] = [];
    const link = createLiveLink(
      0,
      { ...environment, fetch: () => Promise.reject(offline) },
      (...problem) => problems.push(problem),
    );
    link.report(statusChange);
    await Bun.sleep(0);
    expect(problems).toEqual([["the event did not reach the server", offline]]);
  });

  test("asks for a reload when the server says the tasks changed", () => {
    const { environment, streams } = harness();
    let reloads = 0;
    const link = createLiveLink(0, environment, undefined, () => reloads++);
    const disconnect = link.subscribe(() => undefined);
    streams[0]?.dispatchEvent(
      new MessageEvent("refresh", { data: '{"lastRefresh":null}' }),
    );
    expect(reloads).toBe(1);
    disconnect();
    streams[0]?.dispatchEvent(new MessageEvent("refresh", { data: "{}" }));
    expect(reloads).toBe(1);
  });

  test("C1: discards a snapshot older than the retained events", () => {
    const { environment, streams } = harness();
    let reloads = 0;
    const link = createLiveLink(0, environment, undefined, () => reloads++);
    const stop = link.subscribe(() => undefined);
    const answer = sampleAnswer();
    streams[0]?.send(1, answer);
    for (let i = 2; i <= 201; i++) streams[0]?.send(i, statusChange);
    stop();
    expect(
      link.catchUp({ dataset: sampleDataset, sequence: 0 }),
    ).toBeUndefined();
    expect(reloads).toBe(1);
    const fresh = applyEvent(sampleDataset, answer);
    expect(link.catchUp({ dataset: fresh, sequence: 201 })).toBe(fresh);
  });

  test("lays the events received after a reloaded snapshot over it", () => {
    const { environment, streams } = harness();
    const link = createLiveLink(0, environment);
    link.subscribe(() => undefined);
    const waiting = { ...statusChange, to: "waiting", text: "Waits" } as const;
    streams[0]?.send(1, waiting);
    streams[0]?.send(2, statusChange);
    // The reloaded snapshot holds event 1, not event 2.
    const dataset = link.catchUp({ dataset: sampleDataset, sequence: 1 });
    expect(
      dataset?.agents.find((agent) => agent.id === "test-runner")?.status,
    ).toBe("running");
    // A snapshot that holds both needs nothing laid over it.
    expect(link.catchUp({ dataset: sampleDataset, sequence: 2 })).toBe(
      sampleDataset,
    );
  });
});

describe("a new build", () => {
  const announce = (stream: FakeStream | undefined, build: string) =>
    stream?.dispatchEvent(
      new MessageEvent("build", { data: JSON.stringify({ build }) }),
    );

  test("keeps the first build, and reloads only when a different one arrives", () => {
    const { environment, streams } = harness();
    let reloads = 0;
    const link = createLiveLink(
      0,
      environment,
      () => undefined,
      () => undefined,
      () => reloads++,
    );
    link.subscribe(() => undefined);
    announce(streams[0], "0.8.0-a");
    announce(streams[0], "0.8.0-a");
    expect(reloads).toBe(0);
    announce(streams[0], "0.8.0-b");
    expect(reloads).toBe(1);
  });

  test("skips a build message it cannot read, and reports it", () => {
    const { environment, streams } = harness();
    let reloads = 0;
    const problems: { text: string; cause: unknown }[] = [];
    const link = createLiveLink(
      0,
      environment,
      (text, cause) => problems.push({ text, cause }),
      () => undefined,
      () => reloads++,
    );
    link.subscribe(() => undefined);
    streams[0]?.dispatchEvent(new MessageEvent("build", { data: "not json" }));
    announce(streams[0], "0.8.0-a");
    expect(reloads).toBe(0);
    expect(problems).toHaveLength(1);
    expect(problems[0]?.text).toBe("skipped a build message that is not JSON");
    expect(problems[0]?.cause).toBeInstanceOf(SyntaxError);
  });

  test("needs no listeners for a refresh or a new build", () => {
    const { environment, streams } = harness();
    createLiveLink(0, environment).subscribe(() => undefined);
    announce(streams[0], "0.8.0-a");
    announce(streams[0], "0.8.0-b");
    streams[0]?.dispatchEvent(new MessageEvent("refresh", { data: "{}" }));
  });
});

describe("a stream the browser gives up on", () => {
  test("is reopened from the last event, and stays closed after unsubscribing", async () => {
    const { environment, streams } = harness();
    const link = createLiveLink(4, environment);
    const unsubscribe = link.subscribe(() => undefined);
    streams[0]?.send(5, statusChange);
    // A proxy answered the reconnect with an error, so the browser closed it.
    streams[0]!.readyState = 2;
    streams[0]?.dispatchEvent(new Event("error"));
    expect(streams[0]?.closed).toBe(true);
    await Bun.sleep(1100);
    expect(streams).toHaveLength(2);
    expect(streams[1]?.url).toBe("/api/stream?after=5");
    unsubscribe();
    expect(streams[1]?.closed).toBe(true);
  });

  test("is left to the browser while it is still reconnecting", () => {
    const { environment, streams } = harness();
    createLiveLink(0, environment).subscribe(() => undefined);
    streams[0]?.dispatchEvent(new Event("error"));
    expect(streams[0]?.closed).toBe(false);
    expect(streams).toHaveLength(1);
  });
});
