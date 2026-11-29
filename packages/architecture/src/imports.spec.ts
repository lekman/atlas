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
      { specifier: "@atlas/ui", typeOnly: false },
      { specifier: "./style.css", typeOnly: false },
      { specifier: "three", typeOnly: false },
      { specifier: "zod", typeOnly: false },
    ]);
  });

  it("names the package a specifier belongs to", () => {
    expect(Imports.packageOf("@atlas/core/markdown")).toBe("@atlas/core");
    expect(Imports.packageOf("three/addons/x.js")).toBe("three");
    expect(Imports.packageOf("./local")).toBeNull();
  });
});
