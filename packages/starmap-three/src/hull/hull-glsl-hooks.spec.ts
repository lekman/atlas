import { describe, expect, it } from "bun:test";

import { HullGlslHooks } from "./hull-glsl-hooks";

describe("HullGlslHooks", () => {
  it("adds code after a step, or in its place", () => {
    const { source, missing } = HullGlslHooks.apply("a\n#include <x>\nb", [
      { step: "#include <x>", code: "after" },
    ]);
    expect(source).toBe("a\n#include <x>\nafter\nb");
    expect(missing).toEqual([]);
    expect(
      HullGlslHooks.apply("#include <x>", [
        { step: "#include <x>", code: "instead", replaces: true },
      ]).source,
    ).toBe("instead");
  });

  it("lists the steps it could not find", () => {
    expect(
      HullGlslHooks.apply("", [{ step: "#include <gone>", code: "" }]).missing,
    ).toEqual(["#include <gone>"]);
  });

  it("leaves out Starfall's damage, dissolve, selection and haze", () => {
    const all = [...HullGlslHooks.VERTEX, ...HullGlslHooks.FRAGMENT]
      .map((hook) => hook.code)
      .join("\n");
    for (const gone of ["aDamage", "aFade", "aSelected", "uSfHaze", "discard"])
      expect(all).not.toContain(gone);
  });

  it("dims reflections in crevices and widens highlights where the normal turns within a pixel", () => {
    const fragment = HullGlslHooks.FRAGMENT.map((hook) => hook.code).join("\n");
    expect(fragment).toContain("sfSpecOcclusion(");
    expect(fragment).toContain("fwidth(normal)");
  });
});
