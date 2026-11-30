import type { LogLine } from "../log-lines";

/** Props of the tight beam log. */
export type MapLogProps = Readonly<{
  /** The lines to show, oldest first; at most ten. */
  lines: readonly LogLine[];
}>;

/**
 * The tight beam log: messages between agents, events from outside
 * systems, and ships' changes, newest at the bottom. The time stands in its
 * own column, so a line that wraps lines up under its text, and each line
 * stops at two.
 */
export function MapLog({ lines }: MapLogProps) {
  if (!lines.length)
    return (
      <p style={{ margin: 0, color: "var(--secondary)" }}>No messages yet.</p>
    );
  return (
    <ol
      aria-label="Recent messages and events"
      style={{
        listStyle: "none",
        margin: 0,
        padding: 0,
        display: "grid",
        gap: 2,
      }}
    >
      {lines.map((line) => (
        <li
          key={line.key}
          style={{
            display: "grid",
            gridTemplateColumns: "auto 1fr",
            columnGap: 8,
          }}
        >
          <time
            style={{
              color: "var(--secondary)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {line.time}
          </time>
          <span
            style={{
              display: "-webkit-box",
              WebkitBoxOrient: "vertical",
              WebkitLineClamp: 2,
              overflow: "hidden",
              overflowWrap: "anywhere",
            }}
          >
            <b style={{ fontWeight: 500 }}>{line.who}</b> {line.text}
          </span>
        </li>
      ))}
    </ol>
  );
}
