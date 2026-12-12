import { afterAll, describe, expect, test } from "bun:test";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Keychain } from "./keychain";

const root = mkdtempSync(join(tmpdir(), "keychain-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const standIn = (name: string, script: string) => {
  const path = join(root, name);
  writeFileSync(path, `#!/bin/sh\n${script}\n`);
  chmodSync(path, 0o755);
  return path;
};

describe("Keychain", () => {
  test("reads the token for the service, stripped", async () => {
    const security = standIn(
      "found",
      '[ "$1 $2 $3 $4" = "find-generic-password -s halcyon-token -w" ] && echo "  t0ken  "',
    );
    expect(await new Keychain(security).token("halcyon-token")).toBe("t0ken");
  });

  test("says when there is no token", async () => {
    await expect(
      new Keychain(standIn("missing", "exit 44")).token("kestrel-token"),
    ).rejects.toThrow("no tasks token in the Keychain under kestrel-token");
    await expect(
      new Keychain(standIn("empty", "echo")).token("kestrel-token"),
    ).rejects.toThrow("no tasks token in the Keychain under kestrel-token");
  });

  test("says when the Keychain cannot be read", async () => {
    await expect(
      new Keychain(join(root, "not-there")).token("x"),
    ).rejects.toThrow("couldn't read the tasks token from the Keychain");
  });
});
