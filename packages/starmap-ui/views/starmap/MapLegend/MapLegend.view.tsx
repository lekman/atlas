import { HudShape } from "../hud";

/** Props of the legend. */
export type MapLegendProps = Readonly<{
  /** CSS colours of the marks the map draws. */
  marks: Readonly<{
    message: string;
    working: string;
    waiting: string;
    outside: string;
    transit: string;
  }>;
}>;

const LINES: ReadonlyArray<[keyof MapLegendProps["marks"], string]> = [
  ["message", "Message"],
  ["working", "Working on a task"],
  ["waiting", "Waiting on you"],
  ["outside", "Inbound from an outside system"],
  ["transit", "In transit"],
];

/** The world's words beside the real ones, so the real term is always one step away. */
const KEY: ReadonlyArray<[string, string]> = [
  ["System", "client"],
  ["Planet", "workstream"],
  ["Asteroid", "task"],
  ["Ship", "agent"],
  ["Tight beam", "message"],
  ["XP", "value points"],
  ["Ore", "effort points"],
];

/**
 * The legend: what each mark means, in upper case and meaning only, and the
 * key from the world's words to the real terms.
 */
export function MapLegend({ marks }: MapLegendProps) {
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <ul
        style={{
          listStyle: "none",
          margin: 0,
          padding: 0,
          display: "grid",
          gap: 6,
          ...HudShape.title,
          letterSpacing: "var(--hud-tracking-dense)",
        }}
      >
        {LINES.map(([mark, words]) => (
          <li
            key={mark}
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            <span
              aria-hidden="true"
              style={{ width: 14, height: 3, background: marks[mark] }}
            />
            {words}
          </li>
        ))}
      </ul>
      <dl
        style={{
          margin: 0,
          display: "grid",
          gridTemplateColumns: "auto 1fr",
          gap: "2px 10px",
        }}
      >
        {KEY.map(([themed, real]) => (
          <div key={themed} style={{ display: "contents" }}>
            <dt>{themed}</dt>
            <dd style={{ margin: 0, ...HudShape.quiet }}>{real}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
