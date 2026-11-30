import type { CaptionFrame } from "@atlas/starmap";

/** Props of the centre announcement. */
export type CaptionBannerProps = Readonly<{
  /** The caption on screen and where it is in its life, or null. */
  frame: CaptionFrame | null;
}>;

/**
 * The centre announcement: what the camera is showing, in the world's words,
 * with the real term underneath. It grows in and out as the engine says; a
 * screen reader hears the real term.
 */
export function CaptionBanner({ frame }: CaptionBannerProps) {
  if (!frame) return null;
  const { caption } = frame;
  return (
    <div
      role="status"
      aria-label={
        caption.detail ? `${caption.text}, ${caption.detail}` : caption.text
      }
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        maxWidth: "min(520px, calc(100% - 48px))",
        textAlign: "center",
        pointerEvents: "none",
        transform: `translate(-50%, -50%) scale(${frame.scale})`,
        opacity: frame.opacity,
        color: "var(--text)",
        font: "600 16px/1.3 var(--face-label)",
        letterSpacing: "0.06em",
        textShadow: "0 0 6px var(--map-ground, #000)",
      }}
    >
      {caption.text}
      {caption.detail ? (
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
