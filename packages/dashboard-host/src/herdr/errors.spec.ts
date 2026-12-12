import { describe, expect, test } from "bun:test";
import { HerdrError, HerdrTimeout } from "./errors";

describe("Herdr errors", () => {
  test("a timeout is a Herdr error with its own name", () => {
    const timeout = new HerdrTimeout("hc send took longer than 15 seconds");
    expect(timeout).toBeInstanceOf(HerdrError);
    expect(timeout.name).toBe("HerdrTimeout");
    expect(new HerdrError("x").name).toBe("HerdrError");
    expect(timeout.message).toBe("hc send took longer than 15 seconds");
  });
});
