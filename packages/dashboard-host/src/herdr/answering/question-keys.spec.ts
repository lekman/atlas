import { describe, expect, test } from "bun:test";
import { DialogScreen } from "./dialog-screen";
import { QuestionKeys } from "./question-keys";
import { FakeClock, FakeTerminals } from "./tests/fake-terminal";
import { MULTI, SINGLE } from "./tests/older-screens";
import { Refusal } from "./tests/refusal";

const question = (screen: string) => {
  const { hc, terminals } = FakeTerminals.of(() => screen);
  return { hc, keys: new QuestionKeys(terminals, new FakeClock(), "t3") };
};

describe("QuestionKeys", () => {
  test("shows: a question, and the one asked", () => {
    const dialog = DialogScreen.read(SINGLE);
    expect(QuestionKeys.shows(dialog, "Which depot opens first?")).toBe(true);
    expect(QuestionKeys.shows(dialog, "Which gates need a check?")).toBe(false);
  });

  test("an answer with neither a pick nor own words presses nothing", async () => {
    const { hc, keys } = question(SINGLE);
    await Refusal.herdr(
      keys.one(DialogScreen.read(SINGLE), {
        question: "Which depot opens first?",
        picks: [" "],
      }),
      /^give a choice or an answer in your own words$/,
    );
    expect(hc.ran).toEqual([]);
  });

  test("a multi-select question with no Next or Submit under it is refused before moving on", async () => {
    const screen = MULTI.replace("     Submit\n", "");
    const { keys } = question(screen);
    await Refusal.herdr(
      keys.multi(DialogScreen.read(screen), ["Gate 1", "Gate 3"], null),
      /^no Next or Submit under the question in t3$/,
    );
  });

  test("the cursor goes to the Other row, emptied of words typed before", async () => {
    const { hc, keys } = question(MULTI);
    await keys.toOther(DialogScreen.read(MULTI));
    expect(hc.ran).toEqual([["keys", "t3", "down", "ctrl+u"]]);
  });
});
