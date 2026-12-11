import { describe, expect, test } from "bun:test";
import { EditError } from "./edit-error";

describe("EditError", () => {
  test("carries its words and its kind", () => {
    const error = new EditError("that item is already done");
    expect(error.message).toBe("that item is already done");
    expect(error.name).toBe("EditError");
    expect(error).toBeInstanceOf(Error);
  });
});
