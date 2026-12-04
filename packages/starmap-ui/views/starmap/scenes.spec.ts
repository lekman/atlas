import { describe, expect, it } from "bun:test";

import { StarMapScenes } from "./scenes";

describe("StarMapScenes", () => {
  it("draws with nothing until the app provides a renderer", () => {
    const fallback = (
      StarMapScenes as unknown as {
        _currentValue: (c: HTMLCanvasElement) => unknown;
      }
    )._currentValue;
    expect(fallback({} as HTMLCanvasElement)).toBeNull();
  });
});
