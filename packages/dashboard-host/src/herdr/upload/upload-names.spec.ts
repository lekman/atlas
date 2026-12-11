import { describe, expect, test } from "bun:test";
import { UPLOAD_NAME_MAX } from "./types";
import { UploadNames } from "./upload-names";
import { Fast } from "../../core/tests/fast";

describe("UploadNames", () => {
  test("a name never leaves the folder", () => {
    for (const given of [
      "../../etc/passwd",
      "/etc/passwd",
      "..\\..\\x.txt",
      "..",
      ".hidden",
      "a/../../b.txt",
    ]) {
      const name = UploadNames.safe(given);
      expect(name).not.toContain("/");
      expect(name).not.toContain("\\");
      expect(name.startsWith(".")).toBe(false);
      expect(name).not.toContain("..");
    }
  });

  test("plain names stay and odd ones are plain", () => {
    expect(UploadNames.safe("yard plan (v2).pdf")).toBe("yard_plan_v2_.pdf");
    expect(UploadNames.safe("notes.md")).toBe("notes.md");
    expect(UploadNames.safe("")).toBe("file");
    expect(UploadNames.safe(`${"x".repeat(300)}.png`).endsWith(".png")).toBe(
      true,
    );
    expect(
      UploadNames.safe(`${"x".repeat(300)}.png`).length,
    ).toBeLessThanOrEqual(UPLOAD_NAME_MAX);
  });

  // Not in the Python tests: values Python gives for the same calls.
  test("matches what Python's safe_name gives", () => {
    expect(UploadNames.safe("._report_.")).toBe("report");
    expect(UploadNames.safe("a  b😀c.txt")).toBe("a_b_c.txt");
    expect(UploadNames.safe(`${"y".repeat(120)}.verylongextension`)).toBe(
      "y".repeat(100),
    );
    expect(UploadNames.safe(`${"z".repeat(98)}.ab`)).toBe(
      `${"z".repeat(97)}.ab`,
    );
  });

  test("numbered puts the number before the extension and stays within the limit", () => {
    expect(UploadNames.numbered("a.txt", 2)).toBe("a-2.txt");
    expect(UploadNames.numbered("README", 3)).toBe("README-3");
    expect(UploadNames.numbered("a.", 2)).toBe("a-2");
    expect(UploadNames.numbered(".env", 2)).toBe(".env-2");
    expect(UploadNames.numbered(`${"a".repeat(96)}.txt`, 12)).toBe(
      `${"a".repeat(93)}-12.txt`,
    );
    expect(UploadNames.numbered(`a.${"b".repeat(97)}`, 2)).toBe(
      `a-2.${"b".repeat(49)}`,
    );
  });

  test("terminalFolder writes the address as one folder name", () => {
    expect(UploadNames.terminalFolder("server/t8")).toBe("server-t8");
    expect(UploadNames.terminalFolder(".t3")).toBe("t3");
    expect(UploadNames.terminalFolder("/")).toBe("terminal");
  });

  test("unique numbers later names that clash ignoring case", () => {
    expect(UploadNames.unique(["a.txt", "A.TXT", "a-2.txt"])).toEqual([
      "a.txt",
      "A-3.TXT",
      "a-2.txt",
    ]);
  });
});

describe("UploadNames on long names", () => {
  test("strips long runs of dots, hyphens and underscores in one pass", () => {
    expect(
      Fast.run(() => UploadNames.terminalFolder(`${Fast.repeat("-")}x`)),
    ).toBe("x");
    expect(Fast.run(() => UploadNames.terminalFolder(Fast.repeat("-")))).toBe(
      "terminal",
    );
    expect(Fast.run(() => UploadNames.safe(`${Fast.repeat("_")}plan.md`))).toBe(
      "plan.md",
    );
  });
});
