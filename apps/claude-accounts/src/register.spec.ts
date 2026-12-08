import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { fakeClaudeOnPath } from "../tests/fake-claude-path";
import { add, copyServers, login } from "./register";
import { Stop } from "./stop";

let home: string;
let accountsPath: string;
let restore: () => void;
let log: ReturnType<typeof spyOn<Console, "log">>;

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), "claude-accounts-register-"));
  accountsPath = join(home, "accounts.json");
  mkdirSync(join(home, ".claude"));
  restore = fakeClaudeOnPath(home);
  log = spyOn(console, "log").mockImplementation(() => undefined);
});

afterEach(() => {
  log.mockRestore();
  restore();
  rmSync(home, { recursive: true, force: true });
});

const printed = () => log.mock.calls.map((call) => String(call[0]));

describe("copyServers", () => {
  test("copies the user-scope MCP servers into the folder's own file", () => {
    const folder = join(home, ".claude-ultra-a");
    mkdirSync(folder);
    expect(copyServers(folder, home)).toBe("0 MCP servers copied");
    writeFileSync(
      join(home, ".claude.json"),
      JSON.stringify({ mcpServers: { tasks: { type: "http" } } }),
    );
    expect(copyServers(folder, home)).toBe("1 MCP server copied");
    const own = JSON.parse(readFileSync(join(folder, ".claude.json"), "utf8"));
    expect(own.mcpServers).toEqual({ tasks: { type: "http" } });
  });

  test("stops when the home file is not JSON", () => {
    writeFileSync(join(home, ".claude.json"), "{ not json");
    expect(() => copyServers(join(home, ".claude-ultra-a"), home)).toThrow(
      Stop,
    );
  });
});

describe("add", () => {
  test("refuses a bad name or address", () => {
    expect(() =>
      add("Ultra A", "you@example.com", undefined, accountsPath, home),
    ).toThrow("lower-case words");
    expect(() => add("ultra-a", "you", undefined, accountsPath, home)).toThrow(
      "--email",
    );
  });

  test("stops, keeping the cause, when another account uses the folder", () => {
    add("ultra-a", "you@example.com", undefined, accountsPath, home);
    const folder = join(home, ".claude-ultra-a");
    let stop: unknown;
    try {
      add("ultra-b", "other@example.com", folder, accountsPath, home);
    } catch (error) {
      stop = error;
    }
    expect(stop).toBeInstanceOf(Stop);
    expect((stop as Stop).message).toContain("ultra-a already uses");
    expect((stop as Stop).cause).toBeInstanceOf(Error);
  });

  test("signs the account in and writes the accounts file", () => {
    add("ultra-a", "you@example.com", undefined, accountsPath, home);
    expect(printed()).toContain("ultra-a: logged in as you@example.com");
    const file = JSON.parse(readFileSync(accountsPath, "utf8"));
    expect(file.accounts).toEqual([
      { name: "ultra-a", directory: "~/.claude-ultra-a" },
    ]);
  });
});

describe("login", () => {
  test("refuses an account that is not in the file", () => {
    add("ultra-a", "you@example.com", undefined, accountsPath, home);
    expect(() => login("ultra-b", undefined, accountsPath, home)).toThrow(
      "There is no account ultra-b",
    );
  });

  test("signs a folder in again, on the address it had", () => {
    add("ultra-a", "you@example.com", undefined, accountsPath, home);
    login("ultra-a", undefined, accountsPath, home);
    expect(printed().at(-1)).toBe("ultra-a: logged in as you@example.com");
  });

  test("stops when the folder is missing", () => {
    add("ultra-a", "you@example.com", undefined, accountsPath, home);
    rmSync(join(home, ".claude-ultra-a"), { recursive: true });
    expect(() => login("ultra-a", undefined, accountsPath, home)).toThrow(
      "is missing",
    );
  });
});
