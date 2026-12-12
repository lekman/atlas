import { describe, expect, test } from "bun:test";
import { DialogAnswering } from "./dialog-answering";
import { FakeDialog } from "./tests/fake-dialog";
import { FakeClock, FakeTerminals } from "./tests/fake-terminal";
import { DEPOT } from "./tests/older-screens";
import { Refusal } from "./tests/refusal";

describe("DialogAnswering", () => {
  test("each call gets its own driver, so a second call starts afresh", async () => {
    const dialog = new FakeDialog([
      DEPOT,
      { ...DEPOT, question: "Which yard?", header: "Yard" },
    ]);
    const answering = new DialogAnswering(
      FakeTerminals.of((args) => dialog.hc(args)).terminals,
      new FakeClock(),
    );
    await answering.answer("t3", [
      { question: DEPOT.question, picks: ["North"] },
      { question: "Which yard?", picks: ["South"] },
    ]);
    expect(dialog.result).toEqual([["North"], ["South"]]);
  });

  test("no question on the screen", async () => {
    const answering = new DialogAnswering(
      FakeTerminals.of(() => "❯ \n").terminals,
      new FakeClock(),
    );
    await Refusal.herdr(
      answering.answer("t3", [{ question: "Q?", picks: ["A"] }]),
      /^no question on the screen of t3$/,
    );
  });
});
