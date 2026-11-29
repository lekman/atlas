import { describe, expect, it } from "bun:test";

import { Rocks } from "./rocks";

describe("Rocks", () => {
  it("places a rock per task and removes those gone", () => {
    const rocks = new Rocks();
    rocks.update([{ id: "t", position: [1, 1, 1], size: 2 }]);
    expect(rocks.group.children).toHaveLength(1);
    expect(rocks.group.children[0]!.position.toArray()).toEqual([1, 1, 1]);
    rocks.update([]);
    expect(rocks.group.children).toHaveLength(0);
  });
});
