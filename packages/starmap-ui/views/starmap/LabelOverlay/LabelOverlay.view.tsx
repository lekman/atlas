import type { PlacedLabel } from "../labels";
import { LabelPlaces } from "../labels";

/** Props of the labels over the Star Map. */
export type LabelOverlayProps = Readonly<{
  /** The labels this frame shows, already placed on the canvas. */
  labels: readonly PlacedLabel[];
}>;

/**
 * The names beside each body on the Star Map, with the world's noun and the
 * real term in small letters underneath. Hidden from screen readers: the
 * canvas has its own name, and the panels list the same things as text.
 * Colours and fonts come from the console's theme variables.
 */
export function LabelOverlay({ labels }: LabelOverlayProps) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {labels.map((label) => (
        <div
          key={label.id}
          className={`starmap-label starmap-label-${label.kind}`}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            whiteSpace: "nowrap",
            transform: LabelPlaces.transform(label),
            opacity: label.opacity,
            color: "var(--text)",
            font: `${label.kind === "system" ? 600 : 500} ${label.kind === "task" ? 10 : 12}px/1.2 var(--face-label)`,
            letterSpacing: "0.04em",
            textShadow: "0 0 4px var(--map-ground, #000)",
          }}
        >
          {label.text}
          <small
            style={{
              display: "block",
              color: "var(--secondary)",
              fontSize: 9.5,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
            }}
          >
            {label.detail}
          </small>
        </div>
      ))}
    </div>
  );
}
