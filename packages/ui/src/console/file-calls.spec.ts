// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json

import { describe, expect, it } from "bun:test";
import { sampleFileCalls } from "@atlas/fixtures";

import { FileCalls } from "./file-calls";

/** The sample call with this tool use id. */
const sample = (id: string) =>
  sampleFileCalls.find(
    (s) => s.toolUseId === `toolu_${id}` && s.role === "tool",
  )!;

describe("FileCalls.read", () => {
  it("reads an Edit as one change, with its diff and counts", () => {
    const edit = sample("edit");
    const read = FileCalls.read(edit.tool, edit.input);
    expect(read).toMatchObject({
      kind: "edit",
      name: "Edit",
      path: "/work/depot/alerts/depot.toml",
    });
    if (read?.kind !== "edit") throw new Error("not an edit");
    expect(read.changes).toHaveLength(1);
    expect(read.changes[0]?.counts).toEqual({ added: 3, removed: 3 });
    expect(read.changes[0]?.everyMatch).toBe(false);
  });

  it("reads a MultiEdit as one change for each edit, and marks one that replaces every match", () => {
    const multi = sample("multi");
    const read = FileCalls.read(multi.tool, multi.input);
    if (read?.kind !== "edit") throw new Error("not an edit");
    expect(read.changes.map((c) => c.everyMatch)).toEqual([false, true]);
    expect(FileCalls.counts(read.changes)).toEqual({ added: 2, removed: 2 });
  });

  it("reads a Write as its content, in the language its extension names", () => {
    const write = sample("write");
    const read = FileCalls.read(write.tool, write.input);
    expect(read).toMatchObject({ kind: "write", language: "toml" });
    expect(read?.kind === "write" && read.content).toStartWith(
      "# Depot alert routes",
    );
  });

  it("reads the part of a long input the host sent, and marks what it cut", () => {
    const edits = [
      { old_string: "a\n", new_string: "b\n" },
      { old_string: "c\n", new_string: "d\n" },
    ];
    const multi = FileCalls.read(
      "MultiEdit",
      JSON.stringify({ file_path: "/a.ts", edits }),
      ["/edits/1/old_string"],
    );
    if (multi?.kind !== "edit") throw new Error("not an edit");
    expect(multi.changes.map((c) => c.cut)).toEqual([false, true]);
    const write = FileCalls.read(
      "Write",
      JSON.stringify({ file_path: "/a.ts", content: "const a = 1;\n" }),
      ["/content"],
    );
    expect(write).toMatchObject({ kind: "write", cut: true });
    const whole = sample("write");
    expect(FileCalls.read(whole.tool, whole.input)).toMatchObject({
      cut: false,
    });
  });

  it("is null for an input the host cut short, which is no longer JSON", () => {
    const edit = sample("edit");
    const cut = `${edit.input!.slice(0, 120)}\n…\n${edit.input!.slice(-80)}`;
    expect(FileCalls.read("Edit", cut)).toBeNull();
    expect(FileCalls.read("Edit", undefined)).toBeNull();
  });

  it("is null for another tool, or an input without its path or texts", () => {
    expect(FileCalls.read("Bash", '{"file_path": "/a"}')).toBeNull();
    expect(FileCalls.read("Edit", '{"old_string": "a"}')).toBeNull();
    expect(
      FileCalls.read("Edit", '{"file_path": "/a", "old_string": "a"}'),
    ).toBeNull();
    expect(
      FileCalls.read("MultiEdit", '{"file_path": "/a", "edits": []}'),
    ).toBeNull();
    expect(FileCalls.read("Write", '{"file_path": "/a"}')).toBeNull();
    expect(FileCalls.read("Write", "[1]")).toBeNull();
  });
});

describe("FileCalls.language", () => {
  it("names the languages the chat colours, and null for the rest", () => {
    expect(FileCalls.language("src/queues.ts")).toBe("ts");
    expect(FileCalls.language("notes/README.MD")).toBe("md");
    expect(FileCalls.language("routes.toml")).toBe("toml");
    expect(FileCalls.language("Makefile")).toBeNull();
    expect(FileCalls.language("data.parquet")).toBeNull();
  });
});

describe("FileCalls.fold", () => {
  const multi = sample("multi");
  const read = FileCalls.read(multi.tool, multi.input);
  const changes = read?.kind === "edit" ? read.changes : [];

  it("keeps every row under the limit", () => {
    expect(FileCalls.fold(changes).hidden).toBe(0);
  });

  it("cuts across the changes at the limit, and counts what it left out", () => {
    const folded = FileCalls.fold(changes, 3);
    expect(folded.rows.map((r) => r.length)).toEqual([2, 1]);
    expect(folded.hidden).toBe(1);
  });
});

describe("FileCalls.size", () => {
  it("counts lines in words, with no line for a newline at the end", () => {
    expect(FileCalls.size("")).toBe("0 lines");
    expect(FileCalls.size("one\n")).toBe("1 line");
    expect(FileCalls.size("one\ntwo")).toBe("2 lines");
  });
});
