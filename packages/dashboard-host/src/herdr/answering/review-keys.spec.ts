import { describe, expect, test } from "bun:test";
import { DialogScreen } from "./dialog-screen";
import { ReviewKeys } from "./review-keys";
import { FakeClock, FakeTerminals } from "./tests/fake-terminal";
import { REVIEW } from "./tests/older-screens";
import { Refusal } from "./tests/refusal";

/** Keys on a screen that shows the review, with the answers already given. */
const review = (expected: string[], screen = REVIEW) => {
  const { hc, terminals } = FakeTerminals.of(() => screen);
  const keys = new ReviewKeys(terminals, new FakeClock(), "t3");
  (keys as unknown as { expected: string[] }).expected.push(...expected);
  return { hc, keys };
};

describe("ReviewKeys", () => {
  test("submits when the review lists each answer as sent", async () => {
    const { hc, keys } = review(["West gate", "Gate 2, the west fence"]);
    await keys.submit();
    expect(hc.ran.at(-1)).toEqual(["keys", "t3", "enter"]);
  });

  test("submits nothing when the review shows another answer", async () => {
    const { hc, keys } = review(["East gate", "Gate 2, the west fence"]);
    await Refusal.herdr(
      keys.submit(),
      /does not show 'East gate'; nothing was submitted/,
    );
    expect(hc.ran.filter((args) => args[0] === "keys")).toEqual([]);
  });

  test("submits nothing when the review lists fewer answers", async () => {
    const { keys } = review(["West gate"]);
    await Refusal.herdr(
      keys.submit(),
      /lists 2 answers; nothing was submitted/,
    );
  });

  test("refuses a review with no Submit answers row", async () => {
    const screen = REVIEW.replace("Submit answers", "Send");
    const { keys } = review([], screen);
    await Refusal.herdr(
      keys.pressSubmit(DialogScreen.read(screen)),
      /no Submit answers/,
    );
  });
});
