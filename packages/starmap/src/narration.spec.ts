import { describe, expect, it } from "bun:test";

import { Narration } from "./narration";

const name = (id: string) => id.toUpperCase();

describe("Narration", () => {
  it("frames a beam, a burn and a ship that needs the reader", () => {
    expect(
      Narration.shot({ kind: "beam", from: "a", to: "b", systems: ["s"] }),
    ).toEqual({ kind: "beam", subject: "a>b", systems: ["s"] });
    expect(
      Narration.shot({
        kind: "departed",
        ship: "a",
        systems: ["s", "t"],
        interstellar: true,
      })?.kind,
    ).toBe("ship-interstellar");
    expect(
      Narration.shot({
        kind: "departed",
        ship: "a",
        systems: ["s"],
        interstellar: false,
      })?.kind,
    ).toBe("ship-transit");
    expect(
      Narration.shot({ kind: "needs", ship: "a", systems: ["s"] })?.kind,
    ).toBe("ship-needs");
    expect(
      Narration.shot({
        kind: "returned",
        ship: "a",
        parent: null,
        systems: ["s"],
      }),
    ).toBeNull();
  });

  it("captions in the themed words, with the real term as the detail", () => {
    const needs = Narration.caption(
      { kind: "needs", ship: "a", systems: ["s"] },
      name,
    );
    expect(needs).toEqual({
      text: "A needs you",
      detail: "Agent A waits on you",
    });
    expect(
      Narration.caption(
        { kind: "beam", from: "a", to: "b", systems: ["s"] },
        name,
      )?.detail,
    ).toBe("Message from A to B");
    expect(
      Narration.caption({ kind: "arrived", ship: "a", systems: ["s"] }, name),
    ).toBeNull();
  });

  it("covers every kind of happening", () => {
    expect(
      Narration.shot({ kind: "arrived", ship: "a", systems: ["s"] })?.kind,
    ).toBe("ship-working");
    expect(
      Narration.caption(
        {
          kind: "departed",
          ship: "a",
          systems: ["s", "t"],
          interstellar: true,
        },
        name,
      )?.text,
    ).toBe("A on an interstellar burn");
    expect(
      Narration.caption(
        { kind: "departed", ship: "a", systems: ["s"], interstellar: false },
        name,
      )?.text,
    ).toBe("A under way");
    expect(
      Narration.caption({ kind: "blocked", ship: "a", systems: ["s"] }, name)
        ?.text,
    ).toBe("A is blocked");
    expect(
      Narration.caption(
        { kind: "launched", ship: "a", parent: "b", systems: ["s"] },
        name,
      )?.detail,
    ).toBe("Subagent A started");
  });
});
