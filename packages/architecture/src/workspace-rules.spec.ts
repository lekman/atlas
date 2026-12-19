// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import type { Workspace } from "./types";
import { WorkspaceRules } from "./workspace-rules";

const workspace = (over: Partial<Workspace>): Workspace => ({
  folder: "packages/a",
  name: "@atlas/a",
  role: "domain",
  dependencies: [],
  devDependencies: [],
  ...over,
});

describe("WorkspaceRules", () => {
  it("asks for a role the kind of workspace allows", () => {
    expect(WorkspaceRules.role(workspace({ role: null }))[0]?.rule).toBe(
      "role-declared",
    );
    expect(WorkspaceRules.role(workspace({ role: "app" }))[0]?.rule).toBe(
      "role-declared",
    );
    expect(
      WorkspaceRules.role(workspace({ folder: "apps/web", role: "app" })),
    ).toEqual([]);
  });

  it("keeps React in design packages and apps", () => {
    expect(
      WorkspaceRules.react(workspace({}), ["packages/a/src/View.tsx"])[0]?.rule,
    ).toBe("react-only-in-design");
    expect(
      WorkspaceRules.react(workspace({ dependencies: ["react"] }), [])[0]?.rule,
    ).toBe("react-only-in-design");
    expect(
      WorkspaceRules.react(workspace({ role: "design" }), [
        "packages/a/views/V.tsx",
      ]),
    ).toEqual([]);
  });

  it("finds React imported from a .ts file", () => {
    const found = WorkspaceRules.react(
      workspace({}),
      ["packages/a/src/a.ts"],
      () => 'import { useState } from "react";',
    );
    expect(found[0]?.rule).toBe("react-only-in-design");
  });

  it("judges dependencies and imports by the matrix", () => {
    const core = workspace({
      folder: "packages/core",
      name: "@atlas/core",
      role: "core",
    });
    const three = workspace({
      folder: "packages/three",
      name: "@atlas/three",
      role: "adapter",
    });
    const domain = workspace({
      dependencies: ["@atlas/core"],
      devDependencies: ["@atlas/three"],
    });
    const byName = new Map([core, three, domain].map((w) => [w.name, w]));
    const files: Record<string, string> = {
      "packages/a/src/a.ts":
        'import { x } from "@atlas/core";\nimport { y } from "@atlas/three";',
      "packages/a/src/a.spec.ts": 'import { y } from "@atlas/three";',
    };
    const found = WorkspaceRules.dependencies(
      domain,
      byName,
      Object.keys(files),
      (p) => files[p]!,
    );
    expect(found.map((f) => f.path)).toEqual([
      "packages/a/package.json",
      "packages/a/src/a.ts",
      "packages/a/src/a.spec.ts",
    ]);
  });
});
