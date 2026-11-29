import { describe, expect, it } from "bun:test";

import { StarMapCompanies, StarMapDesigns } from "./designs";

describe("StarMapDesigns", () => {
  it("fixes no design until the app provides some", () => {
    expect(
      (StarMapDesigns as unknown as { _currentValue: object })._currentValue,
    ).toEqual({});
  });

  it("names no company until the app provides some", () => {
    expect(
      (StarMapCompanies as unknown as { _currentValue: readonly string[] })
        ._currentValue,
    ).toEqual([]);
  });
});
