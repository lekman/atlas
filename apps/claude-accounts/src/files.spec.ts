import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  accountsFilePath,
  loadAccounts,
  readIfPresent,
  readJsonObject,
  requireAccounts,
  writeAtomically,
} from "./files";
import { Stop } from "./stop";

let home: string;

/** The cause of the error a call throws. */
function causeOf(call: () => unknown): unknown {
  try {
    call();
  } catch (error) {
    return (error as Error).cause;
  }
  throw new Error("the call did not throw");
}

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), "claude-accounts-files-"));
});

afterEach(() => {
  rmSync(home, { recursive: true, force: true });
});

describe("accountsFilePath", () => {
  test("takes the flag first, then the environment, then the default", () => {
    const environment = { ATLAS_CLAUDE_ACCOUNTS_FILE: " ~/accounts.json " };
    expect(accountsFilePath("~/flag.json", home, environment)).toBe(
      join(home, "flag.json"),
    );
    expect(accountsFilePath(undefined, home, environment)).toBe(
      join(home, "accounts.json"),
    );
    expect(accountsFilePath(undefined, home, {})).toBe(
      join(home, ".config", "atlas", "claude-accounts.json"),
    );
  });
});

describe("writeAtomically", () => {
  test("makes the folder, writes the file for its owner only, and leaves no temporary file", () => {
    const path = join(home, "deep", "folder", "file.json");
    writeAtomically(path, "{}\n");
    expect(readFileSync(path, "utf8")).toBe("{}\n");
    expect(statSync(path).mode & 0o777).toBe(0o600);
    expect(readdirSync(join(home, "deep", "folder"))).toEqual(["file.json"]);
  });

  test("replaces a file that is there, and never writes through a link beside it", () => {
    const path = join(home, "file.json");
    const target = join(home, "target");
    writeFileSync(target, "kept");
    writeFileSync(path, "old");
    symlinkSync(target, `${path}.${process.pid}.temporary`);
    writeAtomically(path, "new");
    expect(readFileSync(path, "utf8")).toBe("new");
    expect(readFileSync(target, "utf8")).toBe("kept");
  });
});

describe("readIfPresent", () => {
  test("gives null for a missing file and the text for a present one", () => {
    const path = join(home, "file.txt");
    expect(readIfPresent(path)).toBeNull();
    writeFileSync(path, "text");
    expect(readIfPresent(path)).toBe("text");
  });

  test("throws any error other than a missing file", () => {
    mkdirSync(join(home, "folder"));
    expect(() => readIfPresent(join(home, "folder"))).toThrow();
  });
});

describe("readJsonObject", () => {
  test("gives null for a missing file and the object for a JSON object", () => {
    const path = join(home, "settings.json");
    expect(readJsonObject(path)).toBeNull();
    writeFileSync(path, '{"a":1}');
    expect(readJsonObject(path)).toEqual({ a: 1 });
  });

  test("stops on a file that is not JSON, or not a JSON object", () => {
    const path = join(home, "settings.json");
    writeFileSync(path, "{ not json");
    expect(() => readJsonObject(path)).toThrow(Stop);
    expect(() => readJsonObject(path)).toThrow("is not JSON");
    expect(causeOf(() => readJsonObject(path))).toBeInstanceOf(SyntaxError);
    writeFileSync(path, "[1]");
    expect(() => readJsonObject(path)).toThrow("is not a JSON object");
  });
});

describe("loadAccounts and requireAccounts", () => {
  test("read a valid accounts file", () => {
    const path = join(home, "accounts.json");
    writeFileSync(
      path,
      JSON.stringify({
        accounts: [{ name: "ultra-a", directory: "~/.claude-ultra-a" }],
        switch: "off",
      }),
    );
    const loaded = requireAccounts(path, home);
    expect(loaded.configuration.settings.accounts[0]?.directory).toBe(
      join(home, ".claude-ultra-a"),
    );
    expect(loadAccounts(path, home)?.body.accounts).toHaveLength(1);
  });

  test("give null or a stop when there is no file", () => {
    const path = join(home, "accounts.json");
    expect(loadAccounts(path, home)).toBeNull();
    expect(() => requireAccounts(path, home)).toThrow(
      "Run claude-accounts add first",
    );
    expect(existsSync(path)).toBe(false);
  });

  test("stop on a file that is not valid", () => {
    const path = join(home, "accounts.json");
    writeFileSync(path, '{"accounts": "none"}');
    expect(() => loadAccounts(path, home)).toThrow(Stop);
    expect(() => loadAccounts(path, home)).toThrow("is not valid");
    expect(causeOf(() => loadAccounts(path, home))).toBeInstanceOf(Error);
  });
});
