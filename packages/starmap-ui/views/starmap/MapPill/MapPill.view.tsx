import type { CSSProperties } from "react";

/** Props of a collapsed panel's pill. */
export type MapPillProps = Readonly<{
  /** The panel's name. */
  label: string;
  /** Where the pill sits, as CSS offsets. */
  place: CSSProperties;
  /** Still under reduced motion: no fade and no pulse. */
  still: boolean;
  /** Called to open the panel again. */
  onOpen(): void;
  /** A count beside the label, shown when above zero. */
  count?: number;
  /** What the count counts, for a screen reader, as "waiting on you". */
  counted?: string;
  /** The colour the pill calls for attention in, or null when it waits on nothing. */
  call?: string | null;
  /** A small dot that says a setting is on, with what it means. */
  live?: string | null;
}>;

/** Words a screen reader reads that take no room on screen. */
const unseen = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
} as const;

/** The pulse, as a ring that widens and fades; the colour comes from `--starmap-call`. */
const HAIL =
  "@keyframes starmap-hail{0%{box-shadow:0 0 0 0 var(--starmap-call)}100%{box-shadow:0 0 0 14px transparent}}";

/**
 * A collapsed panel's pill: a quiet tag in the panel's corner that opens it
 * again, not a control button. While something waits on the reader it
 * carries a count and pulses in the needs-you colour; under reduced motion
 * the ring stays and does not move.
 */
export function MapPill({
  label,
  place,
  still,
  onOpen,
  count = 0,
  counted = "",
  call = null,
  live = null,
}: MapPillProps) {
  const calling = call !== null;
  return (
    <>
      {calling && !still ? <style>{HAIL}</style> : null}
      <button
        type="button"
        onClick={onOpen}
        className="starmap-pill"
        style={
          {
            position: "absolute",
            ...place,
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            minHeight: 28,
            padding: "4px 10px",
            border: calling ? `1px solid ${call}` : 0,
            borderRadius: 999,
            background: "var(--panel)",
            color: calling ? "var(--text)" : "var(--secondary)",
            font: "500 10px/1 var(--face-label)",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            cursor: "pointer",
            transition: still ? "none" : "opacity 0.34s ease",
            "--starmap-call": call ?? "transparent",
            animation:
              calling && !still
                ? "starmap-hail 2.2s ease-out infinite"
                : undefined,
            boxShadow: calling && still ? `0 0 0 2px ${call}` : undefined,
          } as CSSProperties
        }
      >
        <span style={unseen}>Show </span>
        {label}
        {count > 0 ? <span style={unseen}>, </span> : null}
        {count > 0 ? (
          <b
            style={{
              padding: "2px 6px",
              borderRadius: 999,
              background: call ?? "var(--line)",
              color: "var(--map-ground, #060a12)",
              letterSpacing: 0,
            }}
          >
            {count}
          </b>
        ) : null}
        {count > 0 && counted ? (
          <span style={unseen}>{` ${counted}`}</span>
        ) : null}
        {live ? <span style={unseen}>{`, ${live}`}</span> : null}
        {live ? (
          <span
            aria-hidden="true"
            title={live}
            style={{
              width: 7,
              height: 7,
              borderRadius: 4,
              background: "var(--text)",
            }}
          />
        ) : null}
      </button>
    </>
  );
}
