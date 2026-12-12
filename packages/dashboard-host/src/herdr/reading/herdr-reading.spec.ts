import { describe, expect, test } from "bun:test";
import type { Clock, Hc, Log } from "../../core/types";
import { HerdrError } from "../errors";
import { HerdrTerminals } from "../terminals";
import type { PromptReader } from "../types";
import { HerdrReading } from "./herdr-reading";

const clock: Clock = {
  now: () => new Date("2026-12-11T21:03:04Z"),
  sleep: async () => undefined,
  monotonic: () => 0,
};
const prompts: PromptReader = {
  permissionDetail: async () => ({}),
  screenQuestion: async () => null,
  waitingQuestions: () => null,
};

/** The four tools on a fake `hc` that answers every call with `answer`. */
const reading = (answer: () => string) => {
  const logged: unknown[][] = [];
  const hc: Hc = {
    text: async () => answer(),
    bytes: async () => new Uint8Array(),
    withInput: async () => ({ exitCode: 0, stdout: new Uint8Array() }),
    installed: () => false,
    follow: async () => undefined,
  };
  const log: Log = { write: (...parts) => logged.push(parts) };
  const terminals = new HerdrTerminals(hc);
  terminals.rememberLocal("macbook");
  return {
    logged,
    handlers: new HerdrReading(terminals, prompts, clock, log).handlers(),
  };
};

// Not in the Python tests: `dashboard_mcp.handle` for the four reading tools.
describe("HerdrReading", () => {
  test("names the four tools", () => {
    expect(Object.keys(reading(() => "{}").handlers).sort()).toEqual([
      "herdr_agents",
      "herdr_changes",
      "herdr_screen",
      "herdr_thread",
    ]);
  });

  test("a result is answered as structured content and as JSON text", async () => {
    const { handlers } = reading(() => JSON.stringify({ text: "> ls" }));
    const answer = await handlers.herdr_screen?.({ address: "t3" });
    expect(answer?.isError).toBe(false);
    expect(answer?.structuredContent).toMatchObject({
      address: "macbook/t3",
      text: "> ls",
    });
    expect(answer?.content[0]?.text).toStartWith(
      '{"address": "macbook/t3", "machine": "macbook"',
    );
    const changes = await handlers.herdr_changes?.({});
    expect(changes?.structuredContent).toEqual({
      seq: 0,
      changedAt: null,
      following: false,
    });
    expect(changes?.content[0]?.text).toBe(
      '{"seq": 0, "changedAt": null, "following": false}',
    );
  });

  test("a failure is logged and answered with its first 300 characters", async () => {
    const { handlers, logged } = reading(() => {
      throw new HerdrError(`hc ls: ${"x".repeat(400)}`);
    });
    const answer = await handlers.herdr_agents?.({});
    expect(answer?.isError).toBe(true);
    expect(answer?.content[0]?.text).toBe(`hc ls: ${"x".repeat(293)}`);
    expect(logged).toEqual([
      ["herdr_agents", "failed:", `hc ls: ${"x".repeat(400)}`],
    ]);
    const thread = await handlers.herdr_thread?.({ address: "a/b/c" });
    expect(thread?.content[0]?.text).toBe(
      "address must be a Herdr terminal address, such as t3 or server/t8",
    );
  });
});
