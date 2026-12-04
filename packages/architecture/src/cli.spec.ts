import { afterAll, describe, expect, it } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Cli } from "./cli";

const root = mkdtempSync(join(tmpdir(), "atlas-cli-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));
const env = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")),
);

describe("Cli", () => {
  it("fails on a finding and names its rule", () => {
    Bun.spawnSync(["git", "init", "-q"], { cwd: root, env });
    mkdirSync(join(root, "packages/a"), { recursive: true });
    writeFileSync(
      join(root, "packages/a/package.json"),
      JSON.stringify({ name: "@atlas/a" }),
    );
    const found = Cli.findings(root, false);
    expect(found.map((f) => f.rule)).toEqual(["role-declared"]);
    expect(Cli.line(found[0]!)).toEndWith(
      "(atlas architecture: role-declared)",
    );
    expect(Cli.main(["--root", root])).toBe(1);
  });

  it("passes once the finding is fixed", () => {
    writeFileSync(
      join(root, "packages/a/package.json"),
      JSON.stringify({ name: "@atlas/a", architecture: { role: "domain" } }),
    );
    expect(Cli.main(["--root", root])).toBe(0);
  });
});
