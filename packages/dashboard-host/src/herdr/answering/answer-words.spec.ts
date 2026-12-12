import { describe, expect, test } from "bun:test";
import { AnswerWords } from "./answer-words";
import { DialogScreen } from "./dialog-screen";
import { MULTI } from "./tests/older-screens";
import { Refusal } from "./tests/refusal";

const rows = [{ label: "Yes" }, { label: "yes" }, { label: "**Later**" }];

describe("AnswerWords", () => {
  test("plain drops Markdown marks, spaces and case", () => {
    expect(AnswerWords.plain("  **Gate**   _one_ `x` ")).toBe("gate one x");
    expect(AnswerWords.plain(null)).toBe("");
  });

  test("an exact label wins, a loose one counts when alone, and Python's repr names the rest", async () => {
    expect(AnswerWords.resolve(rows, "yes")).toBe(1);
    expect(AnswerWords.resolve(rows, "later")).toBe(2);
    await Refusal.herdr(
      Promise.resolve().then(() => AnswerWords.resolve(rows, "YES")),
      /^'YES' matches more than one choice on the screen; nothing was pressed$/,
    );
    await Refusal.herdr(
      Promise.resolve().then(() => AnswerWords.resolve(rows, "it's")),
      /^"it's" is not one of the choices on the screen$/,
    );
  });

  test("the keys from one row to another", () => {
    expect(AnswerWords.moves(0, 2)).toEqual(["down", "down"]);
    expect(AnswerWords.moves(3, 1)).toEqual(["up", "up"]);
    expect(AnswerWords.moves(1, 1)).toEqual([]);
  });

  test("picks and own words, read loosely", () => {
    expect(AnswerWords.picksOf({ picks: ["A", " ", 3, "B"] })).toEqual([
      "A",
      "B",
    ]);
    expect(AnswerWords.picksOf({ picks: "A" })).toEqual([]);
    expect(AnswerWords.otherOf({ other: "  West  " })).toBe("West");
    expect(AnswerWords.otherOf({ other: "  " })).toBeNull();
    expect(AnswerWords.otherOf({ other: "x".repeat(2100) })?.length).toBe(2000);
  });

  test("the review's words list the picks in the rows' order, then own words", () => {
    const dialog = DialogScreen.read(MULTI);
    expect(
      AnswerWords.reviewWords(
        { picks: ["Gate 3", "Gate 1"], other: "the yard" },
        dialog,
      ),
    ).toBe("Gate 1, Gate 3, the yard");
  });

  test("quotes and backslashes leave own words for the newer review", () => {
    expect(AnswerWords.unquoted('"my \\"own\\" words"')).toBe("my own words");
  });
});
