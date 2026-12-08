import { describe, expect, it } from "bun:test";

import { Failure } from "./failure";

describe("Failure", () => {
  it("names a failure by its code, then its name, and never its message", () => {
    expect(
      Failure.code({ code: "server_unavailable", message: "Tasks/a.md" }),
    ).toBe("server_unavailable");
    expect(Failure.code(new TypeError("Tasks/a.md"))).toBe("TypeError");
    expect(Failure.code(null)).toBe("unknown");
    expect(Failure.code("Tasks/a.md")).toBe("unknown");
  });
});
