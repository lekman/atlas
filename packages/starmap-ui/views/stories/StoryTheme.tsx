import type { CSSProperties, ReactNode } from "react";

/** The hairline HUD's tokens, as the console theme sets them; see console.css for the contrast numbers. */
export const HUD = {
  "--hud-panel": "rgba(4, 8, 12, 0.84)",
  "--hud-menu": "#070b10",
  "--hud-field": "#060a12",
  "--hud-ink": "#060a12",
  "--hud-text": "#e6eef0",
  "--hud-label": "#9db0b5",
  "--hud-stroke": "#cfe3e8",
  "--hud-hairline": "rgba(207, 227, 232, 0.45)",
  "--hud-faint": "rgba(207, 227, 232, 0.16)",
  "--hud-grid": "rgba(207, 227, 232, 0.07)",
  "--hud-selected": "rgba(207, 227, 232, 0.1)",
  "--hud-glow": "rgba(207, 227, 232, 0.35)",
  "--hud-stroke-width": "1px",
  "--hud-tracking": "0.16em",
  "--hud-tracking-dense": "0.06em",
  "--hud-face": '"Inter", ui-sans-serif, system-ui, sans-serif',
  "--hud-face-figure": '"Chakra Petch", ui-sans-serif, system-ui, sans-serif',
} as CSSProperties;

/** The console theme's colours and font, which the app sets on the page, for stories that render a Star Map part alone. */
export const THEME = {
  ...HUD,
  "--map-ground": "#060a12",
  "--panel": "rgba(8, 16, 28, 0.9)",
  "--line": "rgba(94, 220, 255, 0.24)",
  "--text": "#d7e0f0",
  "--secondary": "#a9b6ce",
  "--gold": "#e6d47a",
  "--face-label": '"IBM Plex Mono", ui-monospace, Menlo, monospace',
  background: "#060a12",
  color: "#d7e0f0",
  font: '400 12px/1.4 "IBM Plex Mono", ui-monospace, Menlo, monospace',
} as CSSProperties;

/** A dark box in the console's theme, `width` wide (640 unless set) and `height` high, that holds a story. */
export function StoryTheme({
  height,
  width = 640,
  children,
}: {
  height: number;
  width?: number;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        overflow: "auto",
        ...THEME,
      }}
    >
      {children}
    </div>
  );
}
