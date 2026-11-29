import { describe, expect, it } from "bun:test";

import { Captions } from "./captions";

describe("Captions", () => {
  it("fades in growing, holds, and fades out growing", () => {
    const captions = new Captions();
    captions.announce({ text: "Ops Desk mining" });
    expect(captions.frame(0)).toMatchObject({
      phase: "in",
      scale: 0.94,
      opacity: 0,
    });
    expect(captions.frame(0.9)).toMatchObject({
      phase: "hold",
      scale: 1,
      opacity: 1,
    });
    const fading = captions.frame(0.9 + 4.2 + 0.45);
    expect(fading?.phase).toBe("out");
    expect(fading?.opacity).toBeCloseTo(0.5, 6);
    expect(captions.frame(6.01)).toBeNull();
  });

  it("holds 2.6 seconds when another waits, then shows the next", () => {
    const captions = new Captions();
    captions.announce({ text: "First" });
    captions.announce({ text: "Second" });
    captions.frame(0);
    expect(captions.frame(0.9 + 2.6 + 0.9)?.caption.text).toBe("Second");
  });

  it("keeps at most three waiting, dropping the oldest", () => {
    const captions = new Captions();
    for (const text of ["a", "b", "c", "d", "e"]) captions.announce({ text });
    expect(captions.queued).toBe(3);
    expect(captions.frame(0)?.caption.text).toBe("c");
  });

  it("keeps the fade-out when another caption arrives late", () => {
    const captions = new Captions();
    captions.announce({ text: "First" });
    captions.frame(0);
    captions.announce({ text: "Second" });
    expect(captions.frame(4.51)?.opacity).toBeCloseTo(1, 2);
    const fading = captions.frame(4.51 + 0.45);
    expect(fading?.caption.text).toBe("First");
    expect(fading?.phase).toBe("out");
    expect(fading?.opacity).toBeGreaterThan(0.3);
  });
});
