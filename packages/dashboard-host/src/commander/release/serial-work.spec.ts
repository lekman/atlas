import { describe, expect, test } from "bun:test";
import { SerialWork } from "./serial-work";

describe("SerialWork", () => {
  test("runs one piece at a time, in order, and a failure stops only its own caller", async () => {
    const serial = new SerialWork();
    const order: string[] = [];
    const piece = (name: string, fail = false) =>
      serial.run(async () => {
        order.push(`${name} starts`);
        await Bun.sleep(2);
        order.push(`${name} ends`);
        if (fail) throw new Error(name);
        return name;
      });
    const results = await Promise.allSettled([
      piece("a"),
      piece("b", true),
      piece("c"),
    ]);
    expect(order).toEqual([
      "a starts",
      "a ends",
      "b starts",
      "b ends",
      "c starts",
      "c ends",
    ]);
    expect(results.map((result) => result.status)).toEqual([
      "fulfilled",
      "rejected",
      "fulfilled",
    ]);
  });
});
