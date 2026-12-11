import { describe, expect, test } from "bun:test";
import { TasksError } from "./errors";

describe("TasksError", () => {
  test("keeps its words and its name", () => {
    const error = new TasksError("tasks.json isn't set up");
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("TasksError");
    expect(error.message).toBe("tasks.json isn't set up");
  });
});
