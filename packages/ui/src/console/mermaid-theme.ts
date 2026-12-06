/** The console colours a diagram takes, by custom property, and the value each falls back to outside the console. */
const COLOURS = {
  "--map-ground": "#060a12",
  "--panel": "#0d1422",
  "--card": "#0a111d",
  "--line": "#1e2a40",
  "--line-strong": "#2b3a57",
  "--line-faint": "#5b6b8c",
  "--hud-text": "#e6eef0",
  "--hud-label": "#9db0b5",
} as const;

/** A console colour a diagram takes, by its custom property. */
export type DiagramColour = keyof typeof COLOURS;

/**
 * The system faces, the same in the page and in an image. A diagram is
 * measured in the page and drawn in an `<img>`, which cannot use the
 * page's web fonts, so a web font would measure one width and draw another.
 */
const FACES = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';

/** Mermaid's settings, as much of them as the chat sets. */
export interface MermaidSettings {
  startOnLoad: false;
  securityLevel: "strict";
  theme: "base";
  darkMode: true;
  htmlLabels: false;
  fontFamily: string;
  flowchart: { htmlLabels: false };
  themeVariables: Record<string, string | boolean>;
}

/**
 * How a Mermaid diagram in the chat is set up: strict security, so text
 * in a diagram is never markup and nothing in it can be clicked to run,
 * and the base theme coloured from the console's own custom properties,
 * so a diagram sits on the chat's ground in its hairline greys and never
 * takes a status hue. Labels are SVG text, not HTML, so the diagram draws
 * the same inside an `<img>`.
 */
export class MermaidTheme {
  /** The settings, reading each colour with `read` (a custom property's value, or "" when it has none). */
  static settings(read: (name: DiagramColour) => string): MermaidSettings {
    const c = (name: DiagramColour) => MermaidTheme.colour(read(name), name);
    return {
      startOnLoad: false,
      securityLevel: "strict",
      theme: "base",
      darkMode: true,
      htmlLabels: false,
      fontFamily: FACES,
      flowchart: { htmlLabels: false },
      themeVariables: {
        darkMode: true,
        fontFamily: FACES,
        fontSize: "13px",
        background: c("--map-ground"),
        mainBkg: c("--panel"),
        primaryColor: c("--panel"),
        primaryTextColor: c("--hud-text"),
        primaryBorderColor: c("--line-faint"),
        secondaryColor: c("--line"),
        tertiaryColor: c("--card"),
        textColor: c("--hud-text"),
        titleColor: c("--hud-text"),
        lineColor: c("--hud-label"),
        nodeBorder: c("--line-faint"),
        clusterBkg: c("--card"),
        clusterBorder: c("--line-strong"),
        edgeLabelBackground: c("--map-ground"),
        noteBkgColor: c("--line"),
        noteTextColor: c("--hud-text"),
        noteBorderColor: c("--line-faint"),
        actorBkg: c("--panel"),
        actorBorder: c("--line-faint"),
        actorTextColor: c("--hud-text"),
        signalColor: c("--hud-label"),
        signalTextColor: c("--hud-text"),
      },
    };
  }

  /** A colour Mermaid can read: a hex value as the property gives it, else the console's own value for it. */
  static colour(value: string, name: DiagramColour): string {
    const trimmed = value.trim();
    return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)
      ? trimmed
      : COLOURS[name];
  }
}
