// Ported from test_herdr_ask.py (Permission, the reading half): a permission prompt's rows, a wrapped
// label, and the row that takes your own words.
import { describe, expect, test } from "bun:test";
import { PERMISSION, SINGLE } from "./tests/older-screens";
import { PermissionScreen } from "./permission-screen";
import { PERMISSION as OLDER_PERMISSION } from "./tests/herdr-screens";

describe("PermissionScreen", () => {
  test("reads the rows with a wrapped label and the row for own words", () => {
    const got = PermissionScreen.read(PERMISSION);
    expect(got?.rows.map((r) => r.label)).toEqual([
      "Yes",
      "Yes, and don't ask again for mkdir -p yard and touch yard/gate.txt commands in /work/yard",
      "Yes, and switch to auto mode · auto mode handles these prompts for you",
      "No",
    ]);
    expect([got?.other, got?.amend]).toEqual([3, true]);
    expect(PermissionScreen.read(SINGLE)).toBeNull();
  });

  test("no row for own words without Tab to amend", () => {
    const got = PermissionScreen.read(
      PERMISSION.replace(" · Tab to amend", ""),
    );
    expect(got?.other).toBe(-1);
  });

  test("an older prompt lists the row for own words itself, and the cursor's row", () => {
    const got = PermissionScreen.read(OLDER_PERMISSION);
    expect([got?.ask, got?.other, got?.amend]).toEqual([
      "Do you want to proceed?",
      2,
      false,
    ]);
    expect(got?.rows.map((r) => r.cursor)).toEqual([true, false, false]);
  });
});
