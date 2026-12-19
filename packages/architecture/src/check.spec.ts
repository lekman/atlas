import { describe, expect, it } from "bun:test";

import { ArchitectureCheck } from "./check";
import type { Repository } from "./types";

const repository = (over: Partial<Repository>): Repository => {
  const files: Record<string, string> = {
    "packages/a/package.json": "{}",
    "packages/a/src/rule.ts": "/** A rule. */\nexport class Rule {}\n",
    "packages/a/src/rule.spec.ts": "",
    "packages/b/src/old.ts": "export const loose = 1;\n",
  };
  return {
    files: Object.keys(files),
    read: (p) => files[p] ?? "",
    workspaces: [
      {
        folder: "packages/a",
        name: "@atlas/a",
        role: "domain",
        dependencies: [],
        devDependencies: [],
      },
      {
        folder: "packages/b",
        name: "@atlas/b",
        role: "domain",
        dependencies: [],
        devDependencies: [],
      },
    ],
    settings: {
      adopted: ["packages/a/**"],
      known: {},
      warnings: {},
      baseline: {},
    },
    changed: null,
    ...over,
  };
};

describe("ArchitectureCheck", () => {
  it("checks the adopted folders and passes a clean one", () => {
    expect(ArchitectureCheck.subjects(repository({}))).toEqual([
      "packages/a/src/rule.ts",
    ]);
    expect(ArchitectureCheck.run(repository({}))).toEqual([]);
  });

  it("holds a changed file outside them to the rule", () => {
    const found = ArchitectureCheck.run(
      repository({ changed: ["packages/b/src/old.ts"] }),
    );
    expect(found.map((f) => f.rule).sort()).toEqual([
      "exports-documented",
      "spec-beside-logic",
    ]);
  });

  it("takes known findings off", () => {
    const known = {
      "exports-documented": { "packages/b/src/old.ts": 1 },
      "spec-beside-logic": { "packages/b/src/old.ts": 1 },
    };
    const found = ArchitectureCheck.run(
      repository({
        changed: ["packages/b/src/old.ts"],
        settings: { adopted: [], known, warnings: {}, baseline: {} },
      }),
    );
    expect(found).toEqual([]);
  });
});
