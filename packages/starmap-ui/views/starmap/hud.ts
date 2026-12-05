import type { CSSProperties } from "react";

/** One straight stroke in the bright hairline colour, as a background layer. */
const STROKE = "linear-gradient(var(--hud-stroke), var(--hud-stroke))";

/** The corners the brackets sit in, each twice: one arm across, one arm down. */
const CORNERS = [
  "top left",
  "top left",
  "top right",
  "top right",
  "bottom left",
  "bottom left",
  "bottom right",
  "bottom right",
] as const;

/**
 * The shapes the Star Map's hairline HUD shares across its panels: corner
 * brackets in place of a full box, a sparse dot grid, caps labels with
 * wide tracking, and tabular figures. Every colour and face is a theme
 * custom property (`--hud-*`), so the shapes hold no colour of their own.
 */
export class HudShape {
  /**
   * A panel's ground: its translucent fill, four corner brackets `arm`
   * pixels long, and a dot grid every 16 pixels, faint enough that it
   * never competes with text.
   */
  static panel(arm = 10): CSSProperties {
    const width = "var(--hud-stroke-width)";
    const arms = CORNERS.map((_, i) =>
      i % 2 === 0 ? `${arm}px ${width}` : `${width} ${arm}px`,
    );
    return {
      boxSizing: "border-box",
      backgroundColor: "var(--hud-panel)",
      backgroundImage: [
        ...CORNERS.map(() => STROKE),
        "radial-gradient(circle, var(--hud-grid) 0.75px, transparent 1.25px)",
      ].join(", "),
      backgroundSize: [...arms, "16px 16px"].join(", "),
      backgroundPosition: [...CORNERS, "8px 8px"].join(", "),
      backgroundRepeat: [...CORNERS.map(() => "no-repeat"), "repeat"].join(
        ", ",
      ),
      borderRadius: 0,
    };
  }

  /** A panel's box: its ground, body text in sentence case, and the text colour. */
  static box(arm = 12): CSSProperties {
    return {
      ...HudShape.panel(arm),
      color: "var(--hud-text)",
      font: "400 13px/1.45 var(--hud-face)",
    };
  }

  /**
   * A small caps label: at least 11 px and regular weight, tracked wide, in
   * the label colour. Short words only; a dense line of metadata uses
   * `dense`.
   */
  static readonly label: CSSProperties = {
    font: "400 11px/1.3 var(--hud-face)",
    letterSpacing: "var(--hud-tracking)",
    textTransform: "uppercase",
    color: "var(--hud-label)",
  };

  /** The caps label tracked close, for a dense line of metadata where a name must not be cut short. */
  static readonly dense: CSSProperties = {
    ...HudShape.label,
    letterSpacing: "var(--hud-tracking-dense)",
  };

  /** A panel's title: the caps label, in the text colour. */
  static readonly title: CSSProperties = {
    ...HudShape.label,
    color: "var(--hud-text)",
  };

  /** Secondary words in sentence case: the label colour at body size. */
  static readonly quiet: CSSProperties = { color: "var(--hud-label)" };

  /** A data value: tabular figures, so a changing number keeps its width. */
  static readonly figure: CSSProperties = {
    fontVariantNumeric: "tabular-nums",
    color: "var(--hud-text)",
  };

  /** A hairline that glows faintly on the dark ground. Strokes only, never text. */
  static readonly glow: CSSProperties = {
    filter: "drop-shadow(0 0 2px var(--hud-glow))",
  };

  /** A rule between parts of a panel, in the faint stroke. */
  static readonly rule: CSSProperties = {
    borderTop: "var(--hud-stroke-width) solid var(--hud-faint)",
  };

  /** Words a screen reader reads that take no room on screen. */
  static readonly unseen: CSSProperties = {
    position: "absolute",
    width: 1,
    height: 1,
    overflow: "hidden",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
  };
}
