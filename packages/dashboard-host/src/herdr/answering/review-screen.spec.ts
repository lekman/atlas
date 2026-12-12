import { describe, expect, test } from "bun:test";
import { DialogScreen } from "./dialog-screen";
import { ReviewScreen } from "./review-screen";
import { REVIEW as NEWER_REVIEW } from "./tests/newer-screens";
import { REVIEW, SINGLE } from "./tests/older-screens";

describe("ReviewScreen", () => {
  test("the older review lists each answer after its arrow", () => {
    expect(ReviewScreen.answers(DialogScreen.read(REVIEW).lines)).toEqual([
      "West gate",
      "Gate 2, the west fence",
    ]);
  });

  test("a long answer in the older review wraps onto the next line", () => {
    expect(
      ReviewScreen.answers([
        " ● Q?",
        "   → the west",
        "     fence",
        "",
        "   wrapped no more",
      ]),
    ).toEqual(["the west fence"]);
  });

  test("the newer review lists each tab's answer by its header", () => {
    expect(ReviewScreen.ask(DialogScreen.read(NEWER_REVIEW))).toEqual([
      "North gate",
      'Smoke, Load, "my own, long words"',
    ]);
  });

  test("an older dialog has no headers, which fails as Python's len(None) did", () => {
    const older = DialogScreen.read(SINGLE);
    expect(() => ReviewScreen.ask(older)).toThrow(
      "object of type 'NoneType' has no len()",
    );
  });
});
