import { describe, expect, test } from "bun:test";
import { PythonUrl } from "./python-url";

describe("PythonUrl", () => {
  test("unquotes UTF-8 runs and keeps what is not an escape", () => {
    expect(PythonUrl.unquote("Projects/Halcyon%20Labs/Caf%C3%A9.md")).toBe(
      "Projects/Halcyon Labs/Café.md",
    );
    expect(PythonUrl.unquote("100%")).toBe("100%");
    expect(PythonUrl.unquote("%zz%2")).toBe("%zz%2");
    expect(PythonUrl.unquote("%C3x")).toBe("�x");
    expect(PythonUrl.unquote("a+b")).toBe("a+b");
  });

  test("quotes as quote_plus does, with ~ kept and * escaped", () => {
    expect(PythonUrl.quotePlus("a b=(c),!*~/")).toBe(
      "a+b%3D%28c%29%2C%21%2A~%2F",
    );
  });

  test("encodes pairs in their order", () => {
    expect(
      PythonUrl.encode({ jql: "assignee = currentUser()", maxResults: "100" }),
    ).toBe("jql=assignee+%3D+currentUser%28%29&maxResults=100");
  });
});
