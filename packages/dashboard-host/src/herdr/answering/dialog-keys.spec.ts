import { describe, expect, test } from "bun:test";
import { DialogKeys } from "./dialog-keys";
import { DialogScreen } from "./dialog-screen";
import { FakeClock, FakeTerminals } from "./tests/fake-terminal";
import { MULTI, SINGLE } from "./tests/older-screens";

/** Keys over a terminal that always shows `screen`. */
const keys = (screen: string) => {
  const { hc, terminals } = FakeTerminals.of(() => screen);
  const clock = new FakeClock();
  return { hc, clock, keys: new DialogKeys(terminals, clock, "t3") };
};

describe("DialogKeys", () => {
  test("a read waits for the terminal to draw, unless told not to", async () => {
    const { hc, clock, keys: driver } = keys(SINGLE);
    expect((await driver.read()).question).toBe("Which depot opens first?");
    await driver.read(false);
    expect(clock.slept).toEqual([0.3]);
    expect(hc.ran).toEqual([
      ["read", "t3"],
      ["read", "t3"],
    ]);
  });

  test("no keys run no hc, and own words are sent with --force", async () => {
    const { hc, keys: driver } = keys(SINGLE);
    await driver.keys();
    await driver.typeOther("West gate");
    expect(hc.ran).toEqual([["send", "--force", "t3", "West gate"]]);
  });

  test("a turn leaves the Other row first, since Left and Right move its caret there", async () => {
    const onOther = MULTI.replace("❯ 3. [✔] Gate 3", "  3. [✔] Gate 3").replace(
      "  4. [ ] the",
      "❯ 4. [ ] the",
    );
    const { hc, keys: driver } = keys(onOther);
    await driver.turn(DialogScreen.read(onOther), "left");
    expect(hc.ran.slice(0, 2)).toEqual([
      ["keys", "t3", "up"],
      ["keys", "t3", "left"],
    ]);
    const single = keys(SINGLE);
    await single.keys.firstTab(DialogScreen.read(SINGLE), 1);
    expect(single.hc.ran.filter((r) => r[0] === "keys")).toEqual([
      ["keys", "t3", "left"],
      ["keys", "t3", "left"],
    ]);
  });
});
