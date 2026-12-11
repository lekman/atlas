import { describe, expect, test } from "bun:test";
import { EditQueue } from "./edit-queue";

describe("EditQueue", () => {
  test("runs one piece of work at a time, in order, past a failure", async () => {
    const queue = new EditQueue();
    const seen: string[] = [];
    const slow = queue.run(async () => {
      seen.push("first starts");
      await Bun.sleep(20);
      seen.push("first ends");
      throw new Error("refused");
    });
    const fast = queue.run(async () => {
      seen.push("second");
      return 2;
    });
    await expect(slow).rejects.toThrow("refused");
    expect(await fast).toBe(2);
    expect(seen).toEqual(["first starts", "first ends", "second"]);
  });
});
