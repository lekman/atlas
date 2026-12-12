// Ported from apps/dashboard-host/tests/test_herdr_match.py: a long question as Claude Code draws it
// still matches the question asked, and another question does not.
import { describe, expect, test } from "bun:test";
import { PythonText } from "../../core/python-text";
import { DialogScreen } from "./dialog-screen";
import { ScreenMatch } from "./screen-match";
import { ASKED, SCREEN } from "./tests/match-screens";
import { Fast } from "../../core/tests/fast";

describe("ScreenText", () => {
  test("bars and markers go and the lines join", () => {
    expect(
      ScreenMatch.screenText([
        "│ First part",
        "",
        "┃  and the rest │",
        "❯ last",
      ]),
    ).toBe("First part and the rest last");
  });

  test("quotes, dashes, case and spaces compare alike", () => {
    expect(ScreenMatch.squash("Say “alpha” — or ‘beta’")).toBe(
      ScreenMatch.squash("say \"alpha\" - or 'beta'"),
    );
  });
});

describe("SameQuestion", () => {
  test("a long question wrapped behind bars matches", () => {
    const dialog = DialogScreen.read(SCREEN);
    expect(dialog.kind).toBe("question");
    expect(dialog.rows[0]?.label).toBe("Rewrite history (Recommended)");
    expect(ScreenMatch.sameQuestion(dialog.question, ASKED)).toBe(true);
  });

  test("curly quotes in the asked question match", () => {
    const dialog = DialogScreen.read(SCREEN);
    const curly = ASKED.replace('"alpha"', "“alpha”").replace(
      '"beta"',
      "“beta”",
    );
    expect(ScreenMatch.sameQuestion(dialog.question, curly)).toBe(true);
  });

  test("a word wrapped inside still matches", () => {
    expect(
      ScreenMatch.sameQuestion(
        "Old harbour-map com\nmits (public)",
        "Old harbour-map commits (public)",
      ),
    ).toBe(true);
  });

  test("a question cut on the screen matches", () => {
    expect(
      ScreenMatch.sameQuestion(`${PythonText.cut(ASKED, 70)}…`, ASKED),
    ).toBe(true);
    expect(ScreenMatch.sameQuestion(PythonText.cut(ASKED, 70), ASKED)).toBe(
      true,
    );
  });

  test("a long shared start matches when the ends are drawn apart", () => {
    expect(
      ScreenMatch.sameQuestion(`${PythonText.cut(ASKED, 120)} [link]`, ASKED),
    ).toBe(true);
  });

  test("the same short question ending in dots matches", () => {
    expect(ScreenMatch.sameQuestion("Continue...", "Continue...")).toBe(true);
    expect(ScreenMatch.sameQuestion("Continue…", "Continue…")).toBe(true);
  });

  test("another question is refused", () => {
    const dialog = DialogScreen.read(SCREEN);
    const other = ASKED.replace(
      "Old harbour-map commits",
      "New ferry-route tags",
    );
    expect(ScreenMatch.sameQuestion(dialog.question, other)).toBe(false);
    expect(
      ScreenMatch.sameQuestion(dialog.question, "Which depot opens first?"),
    ).toBe(false);
  });

  test("a short shared start is not enough", () => {
    expect(ScreenMatch.sameQuestion("Old harbour", ASKED)).toBe(false);
    expect(
      ScreenMatch.sameQuestion(
        "Old harbour-map commits (public) contain gamma",
        ASKED,
      ),
    ).toBe(false);
  });

  test("an empty side never matches", () => {
    expect(ScreenMatch.sameQuestion("", ASKED)).toBe(false);
    expect(ScreenMatch.sameQuestion("│ ─────", ASKED)).toBe(false);
  });
});

describe("Squash and the shared start", () => {
  test("NFKC and case folding make full-width and ß compare alike", () => {
    expect(ScreenMatch.squash("ＧＡＴＥ Straße")).toBe("gatestrasse");
  });

  test("the shared start counts code points", () => {
    expect(ScreenMatch.sharedStart("😀ab", "😀ac")).toBe(2);
    expect(ScreenMatch.sharedStart("", "a")).toBe(0);
  });
});

describe("ScreenText on long lines", () => {
  test("strips long runs of spaces and bars in one pass", () => {
    const line = `${Fast.repeat(" │")}Which depot?${Fast.repeat(" ")}x`;
    expect(Fast.run(() => ScreenMatch.screenText([line]))).toBe(
      `Which depot?${Fast.repeat(" ")}x`,
    );
  });
});
