import { describe, expect, it } from "bun:test";

import { Matrix } from "./matrix";
import { ROLES } from "./types";

describe("Matrix", () => {
  it("has a cell for every pair of roles", () => {
    for (const from of ROLES)
      for (const to of ROLES) expect(Matrix.allowance(from, to)).toBeDefined();
  });

  it("lets nothing depend on an app or a service", () => {
    for (const from of ROLES) {
      expect(Matrix.allowance(from, "app")).toBe("no");
      expect(Matrix.allowance(from, "service")).toBe("no");
    }
  });

  it("keeps domain rules out of ports, adapters and apps, except their types", () => {
    for (const from of ["port", "adapter", "app"] as const) {
      expect(
        Matrix.allows(from, "domain", { typeOnly: true, development: false }),
      ).toBe(true);
      expect(
        Matrix.allows(from, "domain", { typeOnly: false, development: false }),
      ).toBe(false);
    }
  });

  it("allows tooling only as a development dependency", () => {
    expect(
      Matrix.allows("domain", "tooling", {
        typeOnly: false,
        development: true,
      }),
    ).toBe(true);
    expect(
      Matrix.allows("domain", "tooling", {
        typeOnly: false,
        development: false,
      }),
    ).toBe(false);
  });

  it("never lets a port reach its adapter", () => {
    expect(
      Matrix.allows("port", "adapter", { typeOnly: true, development: true }),
    ).toBe(false);
  });
});
