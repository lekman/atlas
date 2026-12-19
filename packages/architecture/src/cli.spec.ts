// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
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

  it("compares the baseline with main once main has one", () => {
    const settings = {
      adopted: [],
      known: {},
      warnings: {},
      baseline: { "style/x": ["a.ts"] },
    };
    const repository = {
      files: [],
      read: () => "",
      workspaces: [],
      settings,
      changed: [],
    };
    const before = { ...settings, baseline: {} };
    expect(Cli.branch(repository, '{"warnings":{}}', before)).toEqual([]);
    const later = Cli.branch(
      repository,
      '{"warnings":{},"baseline":{}}',
      before,
    );
    expect(later.map((f) => f.rule)).toEqual(["baseline-only-shrinks"]);
  });

  it("compares the warning counts with main once main has them", () => {
    const settings = {
      adopted: [],
      known: {},
      warnings: { noFloatingPromises: { "a.ts": 2 } },
      baseline: {},
    };
    const files: Record<string, string> = {
      "architecture.json": JSON.stringify({ warnings: settings.warnings }),
    };
    const repository = {
      files: Object.keys(files),
      read: (p: string) => files[p] ?? "",
      workspaces: [],
      settings,
      changed: [],
    };
    const before = {
      ...settings,
      warnings: { noFloatingPromises: { "a.ts": 1 } },
    };
    const first = Cli.branch(repository, "{}", before);
    expect(first).toEqual([]);
    const later = Cli.branch(
      repository,
      JSON.stringify({ warnings: before.warnings }),
      before,
    );
    expect(later.map((f) => f.rule)).toEqual(["warnings-only-shrink"]);
    files["architecture.json"] = "{}";
    const dropped = Cli.branch(repository, JSON.stringify({ warnings: {} }), {
      ...settings,
      warnings: {},
    });
    expect(dropped.map((f) => f.message).join(" ")).toContain(
      "has no warnings section",
    );
  });
});
