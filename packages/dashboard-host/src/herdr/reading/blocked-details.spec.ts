import { beforeEach, describe, expect, test } from "bun:test";
import type { Clock, Hc } from "../../core/types";
import { HerdrTerminals } from "../terminals";
import type { PromptReader, WaitingQuestion } from "../types";
import { BlockedDetails } from "./blocked-details";
import { ThreadReader } from "./thread-reader";

const clock: Clock = {
  now: () => new Date("2026-12-11T21:03:04Z"),
  sleep: async () => undefined,
  monotonic: () => 0,
};
const colour: WaitingQuestion = {
  question: "Which colour do you prefer?",
  header: "Colour",
  multiSelect: false,
  options: [
    { label: "Red", description: "Select red." },
    { label: "Blue", description: "Select blue." },
  ],
};

// Not a Python test class of its own: `blocked_detail` with a fake PromptReader. The permission case is
// ported from test_herdr.py Permission.test_a_command_that_holds_answer_is_still_a_permission_prompt.
describe("BlockedDetails", () => {
  let got: unknown;
  let ran: string[][] = [];
  let asked: string[] = [];
  let waiting: WaitingQuestion[] | null = null;
  let shown: WaitingQuestion | null = null;
  let threadFails = false;

  const details = () => {
    const hc: Hc = {
      text: async (args, timeout) => {
        ran.push([...args, String(timeout)]);
        // One answer serves both `hc get` reads: the status here, and the process the transcript read asks for.
        const foreground = { pid: 1, argv: ["claude"] };
        return JSON.stringify(
          got && typeof got === "object" && !Array.isArray(got)
            ? { ...got, foreground }
            : got,
        );
      },
      bytes: async () =>
        new TextEncoder().encode(
          threadFails
            ? ""
            : "0a1b2c3d-0000-4000-8000-000000000001\n/x/a.jsonl\n0\n0\n",
        ),
      withInput: async () => ({ exitCode: 0, stdout: new Uint8Array() }),
      installed: () => true,
      follow: async () => undefined,
    };
    const prompts: PromptReader = {
      permissionDetail: async (address) => {
        asked.push(`permission ${address}`);
        return {
          options: ["Yes", "No"],
          otherOption: "No, and tell Claude what to do differently",
        };
      },
      screenQuestion: async (address) => {
        asked.push(`screen ${address}`);
        return shown;
      },
      waitingQuestions: (entries) => {
        asked.push(`waiting ${entries.length}`);
        return waiting;
      },
    };
    const terminals = new HerdrTerminals(hc);
    terminals.rememberLocal("macbook");
    return new BlockedDetails(
      terminals,
      prompts,
      new ThreadReader(terminals, clock),
    );
  };

  beforeEach(() => {
    ran = [];
    asked = [];
    waiting = null;
    shown = null;
    threadFails = false;
  });

  test("a command that holds answer is still a permission prompt", async () => {
    got = {
      status: {
        state: "blocked",
        kind: "permission",
        msg: "Approve Bash: echo 'answer: Ready? (a · b)'",
      },
    };
    const detail = await details().read("t3");
    expect(detail.kind).toBe("permission");
    expect(detail).not.toHaveProperty("question");
    expect((detail.options as string[])[0]).toBe("Yes");
    expect(ran[0]).toEqual(["get", "t3", "--json", "10"]);
    expect(asked).toEqual(["permission t3"]);
  });

  test("a question takes every question of its call from the transcript", async () => {
    got = {
      status: {
        state: "blocked",
        msg: "answer: Which colour do you prefer? (Red · Blue)",
      },
    };
    waiting = [colour];
    expect(await details().read("t3")).toEqual({
      kind: "question",
      message: "answer: Which colour do you prefer? (Red · Blue)",
      question: "Which colour do you prefer?",
      options: ["Red", "Blue"],
      questions: [colour],
    });
    expect(asked).toEqual(["waiting 0"]);
  });

  test("a question the transcript does not hold yet is read from the screen", async () => {
    got = { status: { kind: "question", msg: "answer: Which size? (S · M)" } };
    shown = colour;
    expect(await details().read("t3")).toEqual({
      kind: "question",
      message: "answer: Which size? (S · M)",
      question: "Which colour do you prefer?",
      options: ["Red", "Blue"],
      questions: [colour],
    });
    expect(asked).toEqual(["waiting 0", "screen t3"]);
  });

  test("an unreadable transcript gives questions null, and the screen is asked", async () => {
    got = { status: { msg: "answer: Which size? (S · M)" } };
    threadFails = true;
    const detail = await details().read("t3");
    expect(detail.questions).toBeNull();
    expect(asked).toEqual(["screen t3"]);
  });

  test("anything else gives its kind from status, reason, or the record's reason", async () => {
    got = { status: { reason: "trust" }, reason: "other" };
    expect(await details().read("t3")).toEqual({
      kind: "trust",
      message: null,
    });
    got = { status: {}, reason: "other" };
    expect(await details().read("t3")).toEqual({
      kind: "other",
      message: null,
    });
    got = null;
    expect(await details().read("t3")).toEqual({ kind: null, message: null });
    expect(asked).toEqual([]);
  });

  test("an answer that is not an object fails as Python's .get did", async () => {
    got = ["t3"];
    await expect(details().read("t3")).rejects.toThrow(
      "'list' object has no attribute 'get'",
    );
  });
});
