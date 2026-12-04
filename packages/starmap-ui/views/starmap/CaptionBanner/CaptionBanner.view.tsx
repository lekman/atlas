import type { CaptionFrame } from "@atlas/starmap";

/** Props of the centre announcement. */
export type CaptionBannerProps = Readonly<{
  /** The caption on screen and where it is in its life, or null. */
  frame: CaptionFrame | null;
  /** At the top centre, while Beams is open, not dead centre. */
  raised?: boolean;
}>;

/**
 * The centre announcement: what the camera is showing, in the world's words,
 * with the real term underneath; it moves to the top while Beams is open. It grows in and out as the engine says,
 * and a screen reader hears both from a live region that stays mounted.
 */
export function CaptionBanner({ frame, raised = false }: CaptionBannerProps) {
  const caption = frame?.caption;
  // The live region stays mounted, so a screen reader hears each new caption.
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "absolute",
        left: "50%",
        top: raised ? 96 : "50%",
        maxWidth: "min(520px, calc(100% - 48px))",
        textAlign: "center",
        pointerEvents: "none",
        transform: `translate(-50%, -50%) scale(${frame?.scale ?? 1})`,
        opacity: frame?.opacity ?? 0,
        color: "var(--text)",
        font: "600 16px/1.3 var(--face-label)",
        letterSpacing: "0.06em",
        textShadow: "0 0 6px var(--map-ground, #000)",
      }}
    >
      {caption?.text}
      {caption?.detail ? (
        <small
          style={{
            display: "block",
            color: "var(--secondary)",
            fontSize: 11,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
          }}
        >
          {caption.detail}
        </small>
      ) : null}
    </div>
  );
}
