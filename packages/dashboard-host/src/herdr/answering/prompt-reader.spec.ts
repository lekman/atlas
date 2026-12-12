// The reading half of test_herdr_ask_newer.py's BlockedOnANewerDialog (the card shows the question on the
// screen when the transcript does not hold the call) and of test_herdr.py's Permission (a permission
// prompt's rows for the card). blocked_detail itself is ported with the reading tools.
import { describe, expect, test } from "bun:test";
import { HerdrError } from "../errors";
import { HerdrPromptReader } from "./prompt-reader";
import { FakeTerminals, type HcRunner } from "./tests/fake-terminal";
import { PERMISSION } from "./tests/herdr-screens";
import { MULTI } from "./tests/newer-screens";
import { SINGLE } from "./tests/older-screens";
import { PERMISSION as AMENDABLE } from "./tests/older-screens";

const reader = (runner: HcRunner) =>
  new HerdrPromptReader(FakeTerminals.of(runner).terminals);
const failing: HcRunner = () => {
  throw new HerdrError("hc read failed");
};

describe("HerdrPromptReader", () => {
  test("the card shows the question on the screen", async () => {
    const shown = await reader(() => MULTI).screenQuestion("t3");
    expect([shown?.question, shown?.options.map((o) => o.label)]).toEqual([
      "Which checks run?",
      ["Smoke", "Load"],
    ]);
  });

  test("an older dialog or an unreadable screen gives no question", async () => {
    expect(await reader(() => SINGLE).screenQuestion("t3")).toBeNull();
    expect(await reader(failing).screenQuestion("t3")).toBeNull();
  });

  test("a permission prompt's rows, and the row for own words", async () => {
    const detail = await reader(() => PERMISSION).permissionDetail("t3");
    expect(detail.options?.[0]).toBe("Yes");
    expect(detail.otherOption).toBe(
      "No, and tell Claude what to do differently",
    );
    const amendable = await reader(() =>
      AMENDABLE.replace(" · Tab to amend", ""),
    ).permissionDetail("t3");
    expect(amendable.otherOption).toBeNull();
  });

  test("no prompt, or an unreadable screen, gives nothing", async () => {
    expect(await reader(() => SINGLE).permissionDetail("t3")).toEqual({});
    expect(await reader(failing).permissionDetail("t3")).toEqual({});
  });

  test("an error that is not Herdr's is not swallowed", async () => {
    const broken = reader(() => {
      throw new TypeError("broken");
    });
    await expect(broken.permissionDetail("t3")).rejects.toThrow("broken");
  });

  test("the waiting questions come from the transcript's entries", () => {
    expect(reader(() => "").waitingQuestions([])).toBeNull();
  });
});
