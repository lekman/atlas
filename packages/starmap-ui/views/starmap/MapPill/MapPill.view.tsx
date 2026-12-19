// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import type { CSSProperties } from "react";

import { HudShape } from "../hud";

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
const unseen = HudShape.unseen;

/** The pulse, as a ring that widens and fades; the colour comes from `--starmap-call`. */
const HAIL =
  "@keyframes starmap-hail{0%{box-shadow:0 0 0 0 var(--starmap-call)}100%{box-shadow:0 0 0 14px transparent}}";

/**
 * A collapsed panel's pill: a quiet tag in the panel's corner that opens it
 * again, not a control button. Quiet, it is a tracked caps label inside
 * four corner brackets. While something waits on the reader it takes a
 * full border, a count and a pulse in the needs-you colour; under reduced
 * motion the ring stays and does not move. A setting that is on shows as
 * a small reticle.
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
            gap: 8,
            minHeight: 28,
            padding: "4px 12px",
            ...HudShape.panel(6),
            backgroundImage: calling
              ? "none"
              : HudShape.panel(6).backgroundImage,
            border: calling
              ? `var(--hud-stroke-width) solid ${call}`
              : "var(--hud-stroke-width) solid transparent",
            color: calling ? "var(--hud-text)" : "var(--hud-label)",
            font: "400 11px/1 var(--hud-face)",
            letterSpacing: "var(--hud-tracking)",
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
              minWidth: 18,
              padding: "3px 5px",
              textAlign: "center",
              fontWeight: 500,
              fontVariantNumeric: "tabular-nums",
              letterSpacing: 0,
              ...(call
                ? { background: call, color: "var(--hud-ink)" }
                : {
                    border: "var(--hud-stroke-width) solid var(--hud-hairline)",
                    color: "var(--hud-text)",
                  }),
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
              width: 9,
              height: 9,
              borderRadius: "50%",
              border: "var(--hud-stroke-width) solid var(--hud-stroke)",
              background:
                "radial-gradient(circle, var(--hud-stroke) 0 1.5px, transparent 2px)",
              ...HudShape.glow,
            }}
          />
        ) : null}
      </button>
    </>
  );
}
