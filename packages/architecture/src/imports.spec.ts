import { describe, expect, it } from "bun:test";

import { Imports } from "./imports";

describe("Imports", () => {
  it("reads static, type, re-export, side-effect, dynamic and require forms", () => {
    const text = [
      'import { a } from "@atlas/core";',
      'import type { B } from "@atlas/worlds/look";',
      'export { c } from "./c";',
      'import "./style.css";',
      'const d = await import("three");',
      'const e = require("zod");',
      "import {",
      "  f,",
      '} from "@atlas/ui";',
    ].join("\n");
    expect(Imports.of(text)).toEqual([
      { specifier: "@atlas/core", typeOnly: false },
      { specifier: "@atlas/worlds/look", typeOnly: true },
      { specifier: "./c", typeOnly: false },
      { specifier: "./style.css", typeOnly: false },
      { specifier: "@atlas/ui", typeOnly: false },
      { specifier: "three", typeOnly: false },
      { specifier: "zod", typeOnly: false },
    ]);
  });

  it("reads long runs of spaces quickly", () => {
    const started = performance.now();
    Imports.of(`export ${" ".repeat(100_000)}x`);
    Imports.of(`import ${" ".repeat(100_000)}from`);
    expect(performance.now() - started).toBeLessThan(200);
  });

  it("finds the keyword, not a from inside the path", () => {
    expect(Imports.of('import { value } from "./from-json";')).toEqual([
      { specifier: "./from-json", typeOnly: false },
    ]);
  });

  it("follows default and namespace imports across lines", () => {
    const text =
      'import React,\n  { useState } from "react";\nimport * as\n  three from "three";';
    expect(Imports.of(text).map((u) => u.specifier)).toEqual([
      "react",
      "three",
    ]);
  });

  it("reads past import attributes", () => {
    expect(
      Imports.of(
        'import root from "../../package.json" with { type: "json" };',
      )[0]?.specifier,
    ).toBe("../../package.json");
  });

  it("closes an exported declaration at once", () => {
    expect(
      Imports.of(
        'export const x = 1;\nexport class Y {}\nimport { z } from "./z";',
      ),
    ).toEqual([{ specifier: "./z", typeOnly: false }]);
  });

  it("tells when a relative import leaves its workspace", () => {
    expect(Imports.leaves("packages/a/src/x.ts", "./y", "packages/a")).toBe(
      false,
    );
    expect(
      Imports.leaves("packages/a/src/x.ts", "../../b/src/y", "packages/a"),
    ).toBe(true);
  });

  it("names the package a specifier belongs to", () => {
    expect(Imports.packageOf("@atlas/core/markdown")).toBe("@atlas/core");
    expect(Imports.packageOf("three/addons/x.js")).toBe("three");
    expect(Imports.packageOf("./local")).toBeNull();
  });
});
