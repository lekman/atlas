import { describe, expect, test } from "bun:test";
import { Mise } from "./mise";

// Ported from apps/dashboard-host/tests/test_mise_path.py (MisePathTest).
const lookup = (
  which: (name: string) => string | null,
  exists: (path: string) => boolean,
) => ({
  which,
  exists,
  home: "/Users/someone",
  workingFolder: () => "/private/tmp/dashboard-sync-x",
});

describe("MisePathTest", () => {
  test("test_path_first", () => {
    expect(
      Mise.path(
        lookup(
          () => "/somewhere/mise",
          () => true,
        ),
      ),
    ).toBe("/somewhere/mise");
  });

  test("test_homebrew_when_not_on_path", () => {
    // A host started by an app has no login PATH; Homebrew's mise is still found.
    const found = Mise.path(
      lookup(
        () => null,
        (path) => path === "/opt/homebrew/bin/mise",
      ),
    );
    expect(found).toBe("/opt/homebrew/bin/mise");
  });

  test("test_own_installer_place_first", () => {
    expect(
      Mise.path(
        lookup(
          () => null,
          () => true,
        ),
      ),
    ).toBe("/Users/someone/.local/bin/mise");
  });

  test("test_a_relative_path_entry_becomes_absolute", () => {
    // The sync runs in a temporary folder, where bin/mise would not resolve.
    expect(
      Mise.path(
        lookup(
          () => "bin/mise",
          () => true,
        ),
      ),
    ).toBe("/private/tmp/dashboard-sync-x/bin/mise");
  });

  test("test_missing_says_so", () => {
    expect(() =>
      Mise.path(
        lookup(
          () => null,
          () => false,
        ),
      ),
    ).toThrow(/mise not found/);
  });

  test("test_uv_exec_runs_through_mise", () => {
    const command = Mise.uvExec("/opt/homebrew/bin/mise");
    expect(command.slice(0, 3)).toEqual([
      "/opt/homebrew/bin/mise",
      "exec",
      "uv@0.11.28",
    ]);
    expect(command.at(-1)).toBe("python");
  });

  test("normalises as os.path.abspath does", () => {
    expect(Mise.absolute("../bin/./mise", "/a/b")).toBe("/a/bin/mise");
    expect(Mise.absolute("/../x//y", "/a")).toBe("/x/y");
  });
});
