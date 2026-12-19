// biome-ignore-all lint/complexity/noCommaOperator: baseline in architecture.json
import { describe, expect, test } from "bun:test";
import type { AtlasEvent, Dataset } from "@atlas/core";

import type { DashboardAnswer } from "./dashboard-host";
import { HerdrWaitingReader } from "./herdr-waiting";

const dataset = {
  agents: [
    { id: "depot", name: "Depot", host: "Laptop", status: "idle", note: "" },
  ],
} as unknown as Dataset;

const answer = (text: string): DashboardAnswer => ({
  ok: true,
  result: {
    structuredContent: {
      local: "server",
      machines: [{ name: "laptop", state: "connected" }],
      terminals: [
        {
          address: "laptop/t2",
          machine: "laptop",
          space: "Depot",
          tab: "Depot",
          agent: "claude-code",
          status: "done",
          lastSaid: { text },
        },
      ],
    },
  },
});

const reader = (
  call: () => Promise<DashboardAnswer>,
  timeoutMilliseconds = 1000,
) => {
  const events: AtlasEvent[] = [];
  const herdr = new HerdrWaitingReader({
    dashboard: { call },
    timeoutMilliseconds,
    now: () => new Date("2026-12-12T13:22:00Z"),
  });
  herdr.connect({ dataset: () => dataset, record: (e) => events.push(e) });
  return { herdr, events };
};

describe("HerdrWaitingReader", () => {
  test("records waiting once for a finished turn that ends with a To do list", async () => {
    const { herdr, events } = reader(async () =>
      answer("Done.\n\n**To do**\n1. Approve it."),
    );
    await herdr.poll();
    await herdr.poll();
    expect(events).toEqual([
      {
        type: "status-change",
        agentId: "depot",
        to: "waiting",
        text: "Waiting on you: 1 item in its To do list",
      },
    ]);
    expect(herdr.health()).toEqual({
      ok: true,
      lastRead: "2026-12-12T13:22:00.000Z",
      error: null,
      holding: 1,
    });
  });

  test("changes nothing and reports the failure when the host errs or is slow", async () => {
    const failing = reader(async () => ({
      ok: false,
      code: "server_unavailable",
      message: "the dashboard host did not answer",
    }));
    await failing.herdr.poll();
    expect(failing.events).toEqual([]);
    expect(failing.herdr.health().error).toBe(
      "the dashboard host did not answer",
    );
    const slow = reader(() => new Promise(() => undefined), 10);
    await slow.herdr.poll();
    expect(slow.events).toEqual([]);
    expect(slow.herdr.health()).toMatchObject({
      ok: false,
      error: "the Herdr read took too long",
    });
  });

  test("starts no new read while a slow one is still out", async () => {
    let calls = 0;
    const slow = reader(() => (calls++, new Promise(() => undefined)), 10);
    await slow.herdr.poll();
    await slow.herdr.poll();
    expect(calls).toBe(1);
  });

  test("tries a change again when recording it failed, and keeps the failure's words fixed", async () => {
    const tries: AtlasEvent[] = [];
    let fail = true;
    const herdr = new HerdrWaitingReader({
      dashboard: {
        call: async () => answer("Done.\n\n**To do**\n1. Approve it."),
      },
    });
    herdr.connect({
      dataset: () => dataset,
      record: (e) => {
        tries.push(e);
        if (fail) throw new Error("disk full at /private/path");
      },
    });
    await herdr.poll();
    expect(herdr.health()).toMatchObject({
      ok: false,
      error: "the read failed",
    });
    fail = false;
    await herdr.poll();
    expect(tries).toHaveLength(2);
    expect(herdr.health().ok).toBe(true);
  });

  test("does nothing before it is connected, and stops its timer", async () => {
    let calls = 0;
    const herdr = new HerdrWaitingReader({
      dashboard: { call: async () => (calls++, answer("x")) },
    });
    await herdr.poll();
    herdr.start();
    herdr.stop();
    expect(calls).toBe(0);
  });
});
