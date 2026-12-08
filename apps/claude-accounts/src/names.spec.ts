import { describe, expect, test } from "bun:test";

import {
  displayFolder,
  expandFolder,
  validAccountName,
  validEmail,
} from "./names";

const home = "/Users/example";

describe("names and addresses", () => {
  test("an account name is lower-case words joined by hyphens", () => {
    expect(validAccountName("ultra-a")).toBe(true);
    expect(validAccountName("Ultra A")).toBe(false);
    expect(validAccountName("-a")).toBe(false);
    expect(validAccountName("")).toBe(false);
  });

  test("an address needs a local part, an at sign and a domain", () => {
    expect(validEmail("you@example.com")).toBe(true);
    expect(validEmail("you@example")).toBe(false);
    expect(validEmail("you example.com")).toBe(false);
  });

  test("folders under the home folder are written with ~/ and read back", () => {
    expect(displayFolder(`${home}/.claude-ultra-a`, home)).toBe(
      "~/.claude-ultra-a",
    );
    expect(displayFolder("/accounts/ultra-a", home)).toBe("/accounts/ultra-a");
    expect(expandFolder("~/.claude-ultra-a", home)).toBe(
      `${home}/.claude-ultra-a`,
    );
    expect(expandFolder("/accounts/ultra-a", home)).toBe("/accounts/ultra-a");
  });
});
