import { describe, expect, test } from "bun:test";
import { Parallel } from "./parallel";

describe("Parallel.map", () => {
  test("keeps the order and runs at most the limit at once", async () => {
    let running = 0;
    let most = 0;
    const got = await Parallel.map([3, 1, 2, 5, 4], 2, async (n) => {
      running++;
      most = Math.max(most, running);
      await Bun.sleep(n);
      running--;
      return n * 10;
    });
    expect(got).toEqual([30, 10, 20, 50, 40]);
    expect(most).toBe(2);
  });

  test("an empty list gives an empty answer", async () => {
    expect(await Parallel.map([], 8, async (n: number) => n)).toEqual([]);
  });

  test("a failure rejects the map", async () => {
    const failing = Parallel.map([1], 1, async () => {
      throw new Error("depot");
    });
    await expect(failing).rejects.toThrow("depot");
  });
});
