import type { CSSProperties, ReactNode } from "react";

/** The console theme's colours and font, which the app sets on the page, for stories that render a Star Map part alone. */
export const THEME = {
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

/** A dark box in the console's theme, `height` high, that holds a story. */
export function StoryTheme({
  height,
  children,
}: {
  height: number;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        position: "relative",
        width: 640,
        height,
        overflow: "auto",
        ...THEME,
      }}
    >
      {children}
    </div>
  );
}
