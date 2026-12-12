import { describe, expect, test } from "bun:test";
import { AnsweringTools } from "./answering-tools";
import { FakeClock, FakeTerminals } from "./tests/fake-terminal";
import { RecordingDialogs } from "./tests/recording-dialogs";

/** A log that keeps its lines. */
const lines: unknown[][] = [];
const log = { write: (...parts: unknown[]) => lines.push(parts) };

describe("AnsweringTools", () => {
  const status = { state: "idle" };
  const { terminals } = FakeTerminals.of((args) =>
    args[0] === "get"
      ? JSON.stringify({ status })
      : args[0] === "send"
        ? '{"started":true}'
        : "",
  );
  const handlers = new AnsweringTools(
    terminals,
    new FakeClock(),
    log,
    new RecordingDialogs(),
  ).handlers();

  test("herdr_send answers its result as JSON text", async () => {
    const got = await handlers.herdr_send?.({ address: "t3", text: "go" });
    expect(got?.isError).toBe(false);
    expect(got?.structuredContent).toEqual({
      address: "t3",
      sent: true,
      at: "2026-12-11T09:30:00.250000+00:00",
    });
    expect(got?.content[0]?.text).toBe(
      '{"address": "t3", "sent": true, "at": "2026-12-11T09:30:00.250000+00:00"}',
    );
  });

  test("a failure is logged and answered in words", async () => {
    const got = await handlers.herdr_answer?.({
      address: "t3",
      question: "Go?",
    });
    expect(got).toEqual({
      content: [{ type: "text", text: "t3 no longer waits on a question" }],
      isError: true,
    });
    expect(lines.at(-1)).toEqual([
      "herdr_answer",
      "failed:",
      "t3 no longer waits on a question",
    ]);
  });

  test("the two tools", () => {
    expect(Object.keys(handlers)).toEqual(["herdr_answer", "herdr_send"]);
  });
});
