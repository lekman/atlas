import { type Detail, PACE, type View } from "@atlas/starmap";

import { type FrameReading, FrameMeter } from "../meter";

/** Props of the Star Map's controls. */
export type MapControlsProps = Readonly<{
  view: View;
  detail: Detail;
  pace: number;
  /** The system the camera stays in, by client id, or null for every system. */
  scope?: string | null;
  /** The systems the camera may keep to; with `onScope`, the systems choice shows. */
  systems?: ReadonlyArray<{ id: string; name: string }>;
  /** The last second of drawing on this device, or null before the first; left out, the drawing line does not show. */
  reading?: FrameReading | null;
  onView(view: View): void;
  onDetail(detail: Detail): void;
  onPace(pace: number): void;
  /** Called with a system to keep to; left out, there is no systems choice, as in Settings. */
  onScope?(clientId: string | null): void;
}>;

const button = (pressed: boolean) => ({
  minHeight: 28,
  padding: "2px 8px",
  font: "inherit",
  color: "inherit",
  background: pressed ? "var(--line)" : "none",
  border: "1px solid var(--line)",
  borderRadius: 4,
  cursor: "pointer",
});

const DETAILS: ReadonlyArray<[Detail, string]> = [
  ["low", "Low"],
  ["medium", "Medium"],
  ["high", "High"],
];

/**
 * The Star Map's controls: 3D or Chart view, which systems the camera may
 * show, the level of detail (Low suits a phone), and the pace of time, from
 * 0.2 to 1. Every choice is kept on this device. Below them, how fast and
 * evenly this device draws, for measuring it. The console's Settings shows
 * the same controls without the systems choice and the drawing line, which
 * belong to the open map.
 */
export function MapControls(props: MapControlsProps) {
  const { view, detail, pace, scope = null, systems = [], onScope } = props;
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div role="group" aria-label="View" style={{ display: "flex", gap: 6 }}>
        <button
          type="button"
          aria-pressed={view === "3d"}
          onClick={() => props.onView("3d")}
          style={button(view === "3d")}
        >
          3D view
        </button>
        <button
          type="button"
          aria-pressed={view === "chart"}
          onClick={() => props.onView("chart")}
          style={button(view === "chart")}
        >
          Chart view
        </button>
      </div>
      {onScope ? (
        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ color: "var(--secondary)" }}>
            Systems the camera shows
          </span>
          <select
            value={scope ?? ""}
            onChange={(e) => onScope(e.target.value || null)}
            style={{
              minHeight: 28,
              font: "inherit",
              color: "inherit",
              background: "var(--map-ground)",
              border: "1px solid var(--line)",
              borderRadius: 4,
            }}
          >
            <option value="">All systems</option>
            {systems.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <div role="group" aria-label="Detail" style={{ display: "flex", gap: 6 }}>
        {DETAILS.map(([level, word]) => (
          <button
            key={level}
            type="button"
            aria-pressed={detail === level}
            onClick={() => props.onDetail(level)}
            style={button(detail === level)}
          >
            {word}
          </button>
        ))}
      </div>
      <label
        style={{
          display: "grid",
          gridTemplateColumns: "auto 1fr auto",
          alignItems: "center",
          gap: 8,
        }}
      >
        <span style={{ color: "var(--secondary)" }}>Pace</span>
        <input
          type="range"
          min={PACE[0]}
          max={PACE[1]}
          step={0.05}
          value={pace}
          onChange={(e) => props.onPace(Number(e.target.value))}
        />
        <output>{pace.toFixed(2)}×</output>
      </label>
      {props.reading === undefined ? null : (
        <p style={{ margin: 0, color: "var(--secondary)" }}>
          Drawing:{" "}
          <output aria-label="Drawing speed">
            {props.reading ? FrameMeter.words(props.reading) : "measuring"}
          </output>
        </p>
      )}
    </div>
  );
}
