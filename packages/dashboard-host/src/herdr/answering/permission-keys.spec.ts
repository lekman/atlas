// Ported from test_herdr_ask.py (Permission, the keys half), driven against FakePermission: Tab on No
// opens it for words, Enter picks a row.
import { describe, expect, test } from "bun:test";
import { PermissionKeys } from "./permission-keys";
import { FakePermission } from "./tests/fake-permission";
import { FakeClock, FakeTerminals, type HcRunner } from "./tests/fake-terminal";
import { PERMISSION } from "./tests/older-screens";
import { Refusal } from "./tests/refusal";

const keys = (runner: HcRunner) =>
  new PermissionKeys(FakeTerminals.of(runner).terminals, new FakeClock());

describe("PermissionKeys", () => {
  test("picks a row by its label", async () => {
    const fake = new FakePermission();
    await keys((args) => fake.hc(args)).answer(
      "t3",
      "Yes, and switch to auto mode · auto mode handles these prompts for you",
      null,
    );
    expect([fake.picked, fake.pressed]).toEqual([2, ["down", "down", "enter"]]);
  });

  test("own words amend No, then go with Enter", async () => {
    const fake = new FakePermission();
    const label = await keys((args) => fake.hc(args)).answer(
      "t3",
      null,
      "Use the depot folder",
    );
    expect(fake.pressed).toEqual([
      "down",
      "down",
      "down",
      "tab",
      "type:Use the depot folder",
    ]);
    expect([fake.picked, fake.words, label]).toEqual([
      3,
      "Use the depot folder",
      "No, and tell Claude what to do differently",
    ]);
  });

  test("own words are refused when no row takes them", async () => {
    const fake = new FakePermission();
    const runner: HcRunner = (args) =>
      args[0] === "read"
        ? PERMISSION.replace(" · Tab to amend", "")
        : fake.hc(args);
    await Refusal.herdr(
      keys(runner).answer("t3", null, "Use the depot folder"),
      /takes no answer in your own words/,
    );
    expect(fake.pressed).toEqual([]);
  });

  test("a screen with no prompt presses nothing", async () => {
    const fake = new FakePermission();
    const runner: HcRunner = (args) =>
      args[0] === "read" ? "❯ \n" : fake.hc(args);
    await Refusal.herdr(
      keys(runner).answer("t3", "Yes", null),
      /no permission prompt on the screen of t3/,
    );
    expect(fake.pressed).toEqual([]);
  });

  test("a row that does not open for words sends nothing", async () => {
    const fake = new FakePermission();
    const runner: HcRunner = (args) =>
      args[0] === "read" ? PERMISSION : fake.hc(args);
    await Refusal.herdr(
      keys(runner).answer("t3", null, "Use the depot folder"),
      /did not open a row for your own words; nothing was sent/,
    );
    expect(fake.pressed).toEqual(["down", "down", "down", "tab"]);
  });
});
