import { describe, expect, test } from "bun:test";
import { PythonOsError } from "./python-os-error";

describe("PythonOsError", () => {
  test("words a missing file as Python did", async () => {
    const read = PythonOsError.around("/nonexistent/Dashboard.md", () =>
      Bun.file("/nonexistent/Dashboard.md").bytes(),
    );
    await expect(read).rejects.toThrow(
      "[Errno 2] No such file or directory: '/nonexistent/Dashboard.md'",
    );
  });

  test("words a folder read as a file", async () => {
    await expect(
      PythonOsError.around("/tmp", () => Bun.file("/tmp").bytes()),
    ).rejects.toThrow("[Errno 21] Is a directory: '/tmp'");
  });

  test("keeps an error Python had no errno for", () => {
    const other = new Error("bad bytes");
    expect(PythonOsError.from(other, "/a")).toBe(other);
  });

  test("quotes a path as Python's repr did", () => {
    expect(PythonOsError.quoted("/a/b.md")).toBe("'/a/b.md'");
    expect(PythonOsError.quoted("/it's.md")).toBe(`"/it's.md"`);
    expect(PythonOsError.quoted(`/it's "x".md`)).toBe(`'/it\\'s "x".md'`);
  });
});
