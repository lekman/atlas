import { describe, expect, test } from "bun:test";
import { HerdrError } from "./errors";
import { HerdrOutput } from "./output";

// Not in the Python tests: error_text and hc_json's parse.
describe("HerdrOutput", () => {
  test("hc's JSON error gives its message, cut to 300 characters", () => {
    expect(
      HerdrOutput.errorText('{"error": {"message": "no such terminal"}}'),
    ).toBe("no such terminal");
    expect(
      HerdrOutput.errorText(
        JSON.stringify({ error: { message: "x".repeat(400) } }),
      ),
    ).toBe("x".repeat(300));
    expect(HerdrOutput.errorText('{"error": {"code": 3}}')).toBe("");
  });

  test("other output gives its first line", () => {
    expect(HerdrOutput.errorText("  no server\nsecond line\n")).toBe(
      "no server",
    );
    expect(HerdrOutput.errorText('{"error": "plain"}')).toBe(
      '{"error": "plain"}',
    );
    expect(HerdrOutput.errorText("   \n ")).toBe("");
  });

  test("JSON is parsed, and anything else is an error naming the command", () => {
    expect(HerdrOutput.json('{"a": 1}', "ls")).toEqual({ a: 1 });
    expect(() => HerdrOutput.json("not json", "ls")).toThrow(
      new HerdrError("hc ls didn't print JSON"),
    );
  });
});
