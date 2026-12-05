import { describe, expect, it } from "bun:test";

import { HudShape } from "./hud";

/** The layers of a CSS background list: split at commas outside any brackets. */
function layers(value: unknown): string[] {
  const parts: string[] = [];
  let depth = 0;
  let part = "";
  for (const char of String(value)) {
    if (char === "(") depth++;
    if (char === ")") depth--;
    if (char === "," && depth === 0) {
      parts.push(part.trim());
      part = "";
    } else part += char;
  }
  return [...parts, part.trim()];
}

describe("HudShape.panel", () => {
  it("gives every background layer a size, a place and a repeat", () => {
    const panel = HudShape.panel(10);
    expect(layers(panel.backgroundImage)).toHaveLength(9);
    expect(layers(panel.backgroundSize)).toHaveLength(9);
    expect(layers(panel.backgroundPosition)).toHaveLength(9);
    expect(layers(panel.backgroundRepeat)).toHaveLength(9);
  });

  it("draws its brackets the given length, and its dot grid in the grid colour", () => {
    const panel = HudShape.panel(12);
    expect(layers(panel.backgroundSize)[0]).toBe(
      "12px var(--hud-stroke-width)",
    );
    expect(layers(panel.backgroundImage)[8]).toContain("var(--hud-grid)");
  });

  it("holds no colour or face of its own", () => {
    const shapes = [
      HudShape.box(),
      HudShape.label,
      HudShape.dense,
      HudShape.title,
      HudShape.quiet,
      HudShape.figure,
      HudShape.glow,
      HudShape.rule,
    ];
    for (const shape of shapes)
      expect(JSON.stringify(shape)).not.toMatch(
        /#[0-9a-f]{3,8}\b|rgba?\(|"Inter"|Chakra/i,
      );
  });
});
