import type { CSSProperties } from "react";

/** A hairline border in the theme's stroke width. */
const hairline = (colour: string) => `var(--hud-stroke-width) solid ${colour}`;

/**
 * The controls of the Star Map's hairline HUD: square-cornered buttons
 * with a hairline edge, a filled button for the one main action, a field
 * on the map's ground, and the rows of an options menu. Button words stay
 * in sentence case at body size, so a long ready answer reads as a
 * sentence. Every colour is a theme custom property.
 */
export class HudControls {
  /** A button with words; `pressed` fills it faintly, as a toggle that is on. */
  static button(pressed = false): CSSProperties {
    return {
      minHeight: 30,
      padding: "4px 10px",
      font: "inherit",
      color: "var(--hud-text)",
      textAlign: "left",
      background: pressed ? "var(--hud-selected)" : "none",
      border: hairline(pressed ? "var(--hud-stroke)" : "var(--hud-hairline)"),
      borderRadius: 0,
      cursor: "pointer",
    };
  }

  /** The one main action, filled in the text colour with ink-coloured words; quiet until it can act. */
  static primary(ready: boolean): CSSProperties {
    return {
      ...HudControls.button(),
      background: ready ? "var(--hud-text)" : "none",
      color: ready ? "var(--hud-ink)" : "var(--hud-label)",
      borderColor: ready ? "var(--hud-text)" : "var(--hud-hairline)",
    };
  }

  /** A small, quiet button beside a row, as Clear. */
  static readonly small: CSSProperties = {
    ...HudControls.button(),
    minHeight: 26,
    padding: "2px 8px",
    color: "var(--hud-label)",
  };

  /** A low button with a word in small caps, as the pilot card's Details. */
  static readonly tag: CSSProperties = {
    minHeight: 24,
    padding: "0 8px",
    font: "400 11px/1 var(--hud-face)",
    letterSpacing: "var(--hud-tracking)",
    textTransform: "uppercase",
    color: "var(--hud-text)",
    background: "none",
    border: hairline("var(--hud-hairline)"),
    borderRadius: 0,
    cursor: "pointer",
  };

  /** A square 24 pixel button with a sign, as a panel's close or options button. */
  static readonly square: CSSProperties = {
    width: 24,
    height: 24,
    padding: 0,
    font: "inherit",
    color: "var(--hud-text)",
    background: "none",
    border: hairline("var(--hud-hairline)"),
    borderRadius: 0,
    cursor: "pointer",
  };

  /** A field the reader types in or picks from, on the map's ground. */
  static readonly field: CSSProperties = {
    minHeight: 30,
    padding: "4px 8px",
    font: "inherit",
    color: "var(--hud-text)",
    background: "var(--hud-field)",
    border: hairline("var(--hud-hairline)"),
    borderRadius: 0,
  };

  /** An options menu's box, over the map. */
  static readonly menu: CSSProperties = {
    position: "fixed",
    zIndex: 2,
    minWidth: 180,
    padding: "4px 0",
    color: "var(--hud-text)",
    font: "400 13px/1.45 var(--hud-face)",
    letterSpacing: "normal",
    textTransform: "none",
    background: "var(--hud-menu)",
    border: hairline("var(--hud-hairline)"),
    borderRadius: 0,
  };

  /** One row of an options menu: a tick column, then its words. */
  static readonly entry: CSSProperties = {
    display: "grid",
    gridTemplateColumns: "16px 1fr",
    alignItems: "center",
    width: "100%",
    minHeight: 32,
    padding: "4px 10px 4px 6px",
    font: "inherit",
    color: "inherit",
    textAlign: "left",
    background: "none",
    border: 0,
    cursor: "pointer",
  };
}
