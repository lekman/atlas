import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { sharedItems } from "./accounts";
import {
  linkedItems,
  makeLinks,
  observe,
  sharedFolder,
  wanted,
} from "./folder";
import { Stop } from "./stop";

let home: string;
let shared: string;

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), "claude-accounts-folder-"));
  shared = sharedFolder(home);
  mkdirSync(shared);
});

afterEach(() => {
  rmSync(home, { recursive: true, force: true });
});

describe("sharedFolder", () => {
  test("is ~/.claude", () => {
    expect(shared).toBe(join(home, ".claude"));
  });
});

describe("observe", () => {
  test("tells a missing path, a link and anything else apart", () => {
    expect(observe(join(home, "none"))).toEqual({ kind: "missing" });
    symlinkSync("/somewhere", join(home, "link"));
    expect(observe(join(home, "link"))).toEqual({
      kind: "link",
      target: "/somewhere",
    });
    expect(observe(shared)).toEqual({ kind: "other" });
  });
});

describe("linkedItems and wanted", () => {
  test("add the files the shared CLAUDE.md imports to the fixed list", () => {
    expect(linkedItems(shared)).toEqual([...sharedItems]);
    writeFileSync(join(shared, "CLAUDE.md"), "@SOUL.md\n");
    expect(linkedItems(shared)).toContainEqual({
      name: "SOUL.md",
      kind: "file",
    });
  });

  test("want every folder, and a file only when the shared folder has it", () => {
    expect(wanted({ name: "projects", kind: "directory" }, shared)).toBe(true);
    const file = { name: "settings.json", kind: "file" } as const;
    expect(wanted(file, shared)).toBe(false);
    writeFileSync(join(shared, "settings.json"), "{}");
    expect(wanted(file, shared)).toBe(true);
  });
});

describe("makeLinks", () => {
  test("makes the folder and its links, and makes none twice", () => {
    writeFileSync(join(shared, "settings.json"), "{}");
    const folder = join(home, ".claude-ultra-a");
    const folders = sharedItems.filter((item) => item.kind === "directory");
    const count = folders.length + 1;
    expect(makeLinks(folder, home)).toBe(
      `${count} shared links in place (${count} new)`,
    );
    expect(readlinkSync(join(folder, "settings.json"))).toBe(
      join(shared, "settings.json"),
    );
    expect(existsSync(join(shared, "projects"))).toBe(true);
    expect(makeLinks(folder, home)).toBe(
      `${count} shared links in place (0 new)`,
    );
  });

  test("refuses the shared folder, the home folder and a file", () => {
    expect(() => makeLinks(shared, home)).toThrow(Stop);
    expect(() => makeLinks(home, home)).toThrow("Give the account its own");
    writeFileSync(join(home, "file"), "");
    expect(() => makeLinks(join(home, "file"), home)).toThrow(
      "is not a folder",
    );
  });

  test("makes a shared folder again when it is gone and its link is kept", () => {
    const folder = join(home, ".claude-ultra-a");
    makeLinks(folder, home);
    rmSync(join(shared, "projects"), { recursive: true });
    makeLinks(folder, home);
    expect(existsSync(join(folder, "projects"))).toBe(true);
  });

  test("refuses a link to the home folder or the shared folder", () => {
    symlinkSync(home, join(home, "alias-home"));
    symlinkSync(shared, join(home, "alias-shared"));
    expect(() => makeLinks(join(home, "alias-home"), home)).toThrow(
      "Give the account its own",
    );
    expect(() => makeLinks(join(home, "alias-shared"), home)).toThrow(
      "Give the account its own",
    );
    expect(existsSync(join(home, "projects"))).toBe(false);
  });

  test("refuses a real folder where a link belongs, before it makes any link", () => {
    const folder = join(home, ".claude-ultra-a");
    mkdirSync(join(folder, "projects"), { recursive: true });
    expect(() => makeLinks(folder, home)).toThrow("is not a link to");
    expect(existsSync(join(folder, "plugins"))).toBe(false);
  });
});
