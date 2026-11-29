import { describe, expect, it } from "bun:test";

import { StarMapDesigns } from "./designs";

describe("StarMapDesigns", () => {
  it("fixes no design until the app provides some", () => {
    expect(
      (StarMapDesigns as unknown as { _currentValue: object })._currentValue,
    ).toEqual({});
  });
});
