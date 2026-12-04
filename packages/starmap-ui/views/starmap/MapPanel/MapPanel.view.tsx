import type { Panel } from "@atlas/starmap";
import type { CSSProperties, ReactNode, Ref } from "react";

import { MapPill, type MapPillProps } from "../MapPill";

/** The corner a panel sits in, and shrinks towards when it collapses; bottom-center is the middle of the bottom edge. */
export type Corner =
  "top-left" | "top-right" | "bottom-left" | "bottom-right" | "bottom-center";

/** Props of one Star Map panel. */
export type MapPanelProps = Readonly<{
  /** Which panel, for the saved collapsed state; Beams keeps its own. */
  id: Panel | "beams";
  /** The panel's name, in its header and on its pill. */
  label: string;
  corner: Corner;
  collapsed: boolean;
  /** Still under reduced motion: no shrink and grow. */
  still: boolean;
  /** Called to collapse or expand this panel. */
  onToggle(id: Panel | "beams"): void;
  children: ReactNode;
  /** The panel's width as CSS; 300 pixels unless set. */
  width?: string;
  /** Controls in the header, before the close button. */
  tools?: ReactNode;
  /** What the pill shows beside the label: a count, a call for attention, a live dot. */
  pill?: Pick<MapPillProps, "count" | "counted" | "call" | "live">;
  /** The panel's box, to measure it. */
  boxRef?: Ref<HTMLElement>;
}>;

/** The offsets for a corner; the bottom centre is moved by `translate`, which leaves `transform` to the shrink. */
const place = (corner: Corner): CSSProperties =>
  corner === "bottom-center"
    ? { bottom: 12, left: "50%", translate: "-50% 0" }
    : {
        [corner.startsWith("top") ? "top" : "bottom"]: 12,
        [corner.endsWith("left") ? "left" : "right"]: 12,
      };

/**
 * A Star Map panel: a label and a square close button in one header, the
 * same in every panel. Closing shrinks it to 14% towards its own corner in
 * 0.34 s while a small pill fades in there; the pill reads as a tag, not a
 * button, and opens the panel again.
 */
export function MapPanel({
  id,
  label,
  corner,
  collapsed,
  still,
  onToggle,
  children,
  width = "min(300px, calc(100% - 24px))",
  tools,
  pill,
  boxRef,
}: MapPanelProps) {
  // Closing hides the panel only once it has shrunk; opening shows it at once.
  const hide = collapsed ? "visibility 0s linear 0.34s" : "visibility 0s";
  const motion = still
    ? "none"
    : `transform 0.34s ease, opacity 0.34s ease, ${hide}`;
  return (
    <>
      <section
        ref={boxRef}
        aria-label={label}
        hidden={collapsed && still}
        className={`starmap-panel starmap-panel-${id}`}
        style={{
          position: "absolute",
          ...place(corner),
          width,
          maxHeight: "calc(50% - 24px)",
          overflow: "auto",
          background: "var(--panel)",
          border: "1px solid var(--line)",
          borderRadius: 8,
          color: "var(--text)",
          font: "400 12px/1.4 var(--face-label)",
          transformOrigin: corner.replace("-", " "),
          transform: collapsed ? "scale(0.14)" : "none",
          opacity: collapsed ? 0 : 1,
          visibility: collapsed ? "hidden" : "visible",
          transition: motion,
        }}
      >
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "8px 10px",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
          }}
        >
          <span style={{ flex: 1, minWidth: 0 }}>{label}</span>
          {tools}
          <button
            type="button"
            aria-label={`Hide ${label}`}
            onClick={() => onToggle(id)}
            style={{
              width: 24,
              height: 24,
              font: "inherit",
              color: "inherit",
              background: "none",
              border: "1px solid var(--line)",
              borderRadius: 4,
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </header>
        <div style={{ padding: "0 10px 10px" }}>{children}</div>
      </section>
      {collapsed ? (
        <MapPill
          label={label}
          place={place(corner)}
          still={still}
          onOpen={() => onToggle(id)}
          {...pill}
        />
      ) : null}
    </>
  );
}
