import { describe, expect, it } from "bun:test";

import { HudControls } from "./hud-controls";

describe("HudControls", () => {
  it("fills a pressed button faintly and edges it in the bright stroke", () => {
    expect(HudControls.button(true).background).toBe("var(--hud-selected)");
    expect(String(HudControls.button(true).border)).toContain(
      "var(--hud-stroke)",
    );
    expect(HudControls.button(false).background).toBe("none");
  });

  it("fills the main action only when it can act, with ink-coloured words", () => {
    expect(HudControls.primary(true)).toMatchObject({
      background: "var(--hud-text)",
      color: "var(--hud-ink)",
    });
    expect(HudControls.primary(false)).toMatchObject({
      background: "none",
      color: "var(--hud-label)",
    });
  });

  it("keeps button words in sentence case at body size, for long ready answers", () => {
    expect(HudControls.button().textTransform).toBeUndefined();
    expect(HudControls.menu.textTransform).toBe("none");
    expect(HudControls.menu.letterSpacing).toBe("normal");
  });

  it("holds no colour of its own", () => {
    const controls = [
      HudControls.button(true),
      HudControls.primary(true),
      HudControls.square,
      HudControls.small,
      HudControls.field,
      HudControls.menu,
      HudControls.entry,
    ];
    for (const control of controls)
      expect(JSON.stringify(control)).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
  });
});
