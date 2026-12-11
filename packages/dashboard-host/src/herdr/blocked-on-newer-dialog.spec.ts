import { describe, expect, test } from "bun:test";
import type { Clock, Hc } from "../core/types";
import { HerdrPromptReader } from "./answering/prompt-reader";
import { MULTI } from "./answering/tests/newer-screens";
import { BlockedDetails } from "./reading/blocked-details";
import { ThreadReader } from "./reading/thread-reader";
import { HerdrTerminals } from "./terminals";
import type { WaitingQuestion } from "./types";

// test_herdr_ask_newer.py BlockedOnANewerDialog: what the card gets when the transcript does not hold
// the waiting call. Porter A's blocked_detail with porter B's real prompt reader on the newer screen.
const status = {
  state: "blocked",
  kind: "question",
  msg: "answer: Which gate opens first? (North · South)",
};
const clock: Clock = {
  now: () => new Date("2026-12-11T21:03:04Z"),
  sleep: async () => undefined,
  monotonic: () => 0,
};
const hc: Hc = {
  text: async (args) =>
    args[0] === "read" ? MULTI : JSON.stringify({ status }),
  bytes: async () => new Uint8Array(),
  withInput: async () => ({ exitCode: 0, stdout: new Uint8Array() }),
  installed: () => true,
  follow: async () => undefined,
};

/** blocked_detail with herdr.waiting_questions replaced, as the Python test replaced it. */
function details(waiting: WaitingQuestion[] | null): BlockedDetails {
  const terminals = new HerdrTerminals(hc);
  const blocked = new BlockedDetails(
    terminals,
    new HerdrPromptReader(terminals),
    new ThreadReader(terminals, clock),
  );
  blocked.waitingQuestions = async () => waiting;
  return blocked;
}

describe("BlockedOnANewerDialog", () => {
  test("the card shows the question on the screen", async () => {
    const detail = await details(null).read("t3");
    expect([detail.question, detail.options]).toEqual([
      "Which checks run?",
      ["Smoke", "Load"],
    ]);
    expect(
      (detail.questions as WaitingQuestion[]).map((q) => q.question),
    ).toEqual(["Which checks run?"]);
  });

  test("the transcript wins when it holds the call", async () => {
    const call: WaitingQuestion[] = [
      {
        question: "Which gate opens first?",
        header: "",
        multiSelect: false,
        options: [],
      },
    ];
    const detail = await details(call).read("t3");
    expect([detail.question, detail.questions]).toEqual([
      "Which gate opens first?",
      call,
    ]);
  });
});
