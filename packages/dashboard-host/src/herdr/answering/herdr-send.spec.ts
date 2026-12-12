// Ported from test_herdr.py (Send): herdr_send reads the terminal's state with `hc get`, then pastes the
// text with `hc send`.
import { describe, expect, test } from "bun:test";
import { HerdrTimeout } from "../errors";
import { HerdrAnswers } from "./herdr-answers";
import { HerdrSend } from "./herdr-send";
import { HerdrPromptReader } from "./prompt-reader";
import { FakeClock, FakeTerminals, type HcRunner } from "./tests/fake-terminal";
import { PERMISSION } from "./tests/herdr-screens";
import { RecordingDialogs } from "./tests/recording-dialogs";
import { Refusal } from "./tests/refusal";
import { SEND_MAX } from "./types";

/** A terminal in the given state, every `hc` call recorded, and herdr_send over it. */
const terminal = (dialogs = new RecordingDialogs()) => {
  const state = {
    state: "idle" as unknown,
    kind: null as unknown,
    msg: null as unknown,
  };
  const ran: string[][] = [];
  let runner: HcRunner = (args) => {
    if (args[0] === "get")
      return JSON.stringify({
        address: "t3",
        status: { app: "claude-code", ...state },
      });
    return args[0] === "send" && !args.includes("--force")
      ? '{"started":true,"status":"idle","turn":1}'
      : "";
  };
  const { terminals } = FakeTerminals.of((args, timeout) => {
    ran.push(args);
    return runner(args, timeout);
  });
  const clock = new FakeClock();
  const answers = new HerdrAnswers(terminals, clock, dialogs);
  const sender = new HerdrSend(
    terminals,
    clock,
    answers,
    new HerdrPromptReader(terminals),
  );
  const base = runner;
  const swap = (next: (base: HcRunner) => HcRunner) => {
    runner = next(base);
  };
  return { state, ran, sender, swap, dialogs };
};
const QUESTION = "answer: Which depot opens first? (North · South)";

describe("Send", () => {
  test("sends to an agent that is idle, done or working", async () => {
    const t = terminal();
    for (const state of ["idle", "done", "working"]) {
      t.ran.length = 0;
      t.state.state = state;
      const got = await t.sender.send({
        address: "macbook/t3",
        text: "  move the depot next  ",
      });
      expect(got.sent).toBe(true);
      expect(t.ran.at(-1)).toEqual([
        "send",
        "macbook/t3",
        "move the depot next",
        "--json",
      ]);
    }
  });

  test("keeps line breaks for one pasted message", async () => {
    const t = terminal();
    await t.sender.send({ address: "t3", text: "first\nsecond\n" });
    expect(t.ran.at(-1)).toEqual(["send", "t3", "first\nsecond", "--json"]);
  });

  test("refuses a prompt it cannot read and types nothing", async () => {
    const t = terminal();
    Object.assign(t.state, {
      state: "blocked",
      kind: "permission",
      msg: "Approve Bash: git push -q",
    });
    await Refusal.herdr(
      t.sender.send({ address: "t3", text: "yes" }),
      /waits on a prompt Atlas cannot read; answer it from its card/,
    );
    expect(t.ran.map((r) => r[0])).toEqual(["get", "read"]);
  });

  test("gives a permission prompt the words on its row for them", async () => {
    const t = terminal();
    Object.assign(t.state, {
      state: "blocked",
      kind: "permission",
      msg: "Approve Bash: git push -q",
    });
    t.swap(
      (base) => (args, timeout) =>
        args[0] === "read" ? PERMISSION : base(args, timeout),
    );
    const got = await t.sender.send({
      address: "t3",
      text: "Push to the fork instead",
    });
    expect(got.sent).toBe(true);
    expect(got.text).toBe("Push to the fork instead");
    expect(t.ran.at(-1)).toEqual([
      "send",
      "--force",
      "t3",
      "Push to the fork instead",
    ]);
  });

  test("answers a waiting question in own words", async () => {
    const t = terminal();
    Object.assign(t.state, {
      state: "blocked",
      kind: "question",
      msg: QUESTION,
    });
    const got = await t.sender.send({
      address: "t3",
      text: " Open the west gate first ",
    });
    expect(t.dialogs.given).toEqual([
      [
        "t3",
        [
          {
            question: "Which depot opens first?",
            picks: [],
            other: "Open the west gate first",
          },
        ],
      ],
    ]);
    expect(got.sent).toBe(true);
    expect(got.asAnswer).toBe(true);
    expect(t.ran.map((r) => r[0])).not.toContain("send");
  });

  test("refuses a terminal with no agent state", async () => {
    const t = terminal();
    t.state.state = null;
    await Refusal.herdr(
      t.sender.send({ address: "t3", text: "ls" }),
      /not running an agent/,
    );
    expect(t.ran.map((r) => r[0])).toEqual(["get"]);
  });

  test("never forces, so hc refuses an agent that blocked after the read", async () => {
    const t = terminal();
    await t.sender.send({ address: "t3", text: "go" });
    expect(t.ran.at(-1)).not.toContain("--force");
  });

  test("an answer that ran out of time is unsure, not refused", async () => {
    const t = terminal(
      new RecordingDialogs(
        new HerdrTimeout("hc send took longer than 15 seconds"),
      ),
    );
    Object.assign(t.state, {
      state: "blocked",
      kind: "question",
      msg: QUESTION,
    });
    const got = await t.sender.send({ address: "t3", text: "West gate" });
    expect(got.sent).toBeNull();
    expect(got.unsure).toBe(true);
    expect(Object.keys(got)).toEqual([
      "address",
      "sent",
      "unsure",
      "asAnswer",
      "reason",
      "at",
    ]);
  });

  test("a send held behind a person's draft is held, not sent", async () => {
    const t = terminal();
    t.swap(() => (args) => {
      if (args[0] === "get")
        return JSON.stringify({ status: { state: "idle" } });
      if (args[0] === "read") return "\u276f half a sentence\n";
      throw new HerdrTimeout("hc send took longer than 10 seconds");
    });
    const got = await t.sender.send({ address: "t3", text: "go" });
    expect(got).toMatchObject({ sent: false, held: true });
  });

  test("sends a long message whole and refuses one over the limit", async () => {
    const t = terminal();
    const text = `${"x".repeat(4000)}\n\n@/tmp/atlas-uploads/t3/up.A/notes.md`;
    await t.sender.send({ address: "t3", text });
    expect(t.ran.at(-1)).toEqual(["send", "t3", text, "--json"]);
    t.ran.length = 0;
    await Refusal.herdr(
      t.sender.send({ address: "t3", text: "x".repeat(SEND_MAX + 1) }),
      /over 8000 characters/,
    );
    expect(t.ran).toEqual([]);
  });

  test("a bad address or no text runs nothing", async () => {
    const t = terminal();
    for (const args of [
      { address: "t3; rm -rf /", text: "x" },
      { address: "t3", text: "  " },
    ])
      await Refusal.herdr(t.sender.send(args));
    expect(t.ran).toEqual([]);
  });

  test("an answer in own words over the Other row's limit is refused", async () => {
    const t = terminal();
    Object.assign(t.state, {
      state: "blocked",
      kind: "question",
      msg: QUESTION,
    });
    await Refusal.herdr(
      t.sender.send({ address: "t3", text: "x".repeat(2001) }),
      /^t3 waits on a question, and an answer in your own words holds at most 2000 characters$/,
    );
  });
});
