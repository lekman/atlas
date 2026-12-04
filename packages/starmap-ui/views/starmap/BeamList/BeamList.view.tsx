import { Beams, type MapBeam } from "../beams";

/** Props of the Beams list. */
export type BeamListProps = Readonly<{
  /** The beams that wait, oldest first, at most ten. */
  beams: readonly MapBeam[];
  /** The beam in the details window, by key, or null. */
  open: string | null;
  /** The needs-you colour, for the dots. */
  waiting: string;
  /** For how long each beam waited. */
  now: Date;
  /** Called with a beam the reader picked. */
  onSelect(key: string): void;
  /** What happened to the last answer, under the list, or null. */
  notice?: string | null;
  /** Called with a beam the reader cleared from the list; without it there is no Clear button. */
  onClear?(key: string): void;
}>;

const clearButton = {
  alignSelf: "start",
  margin: "4px 0 0 4px",
  padding: "2px 6px",
  font: "inherit",
  fontSize: "0.85em",
  color: "var(--secondary)",
  background: "none",
  border: "1px solid var(--line)",
  borderRadius: 4,
  cursor: "pointer",
} as const;

const clip = {
  display: "block",
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
} as const;

/**
 * The Beams list: each question an agent asks the reader, oldest first. A
 * filled dot marks an agent that holds until it is answered, a hollow dot
 * an aside, where the agent keeps working. Each row names the agent, its
 * system, task, holding state and wait, and the question cut to one line.
 * Clear takes a beam off the list without answering it.
 */
export function BeamList({
  beams,
  open,
  waiting,
  now,
  onSelect,
  notice = null,
  onClear,
}: BeamListProps) {
  const said = notice ? (
    <p role="status" style={{ margin: "8px 0 0", color: "var(--secondary)" }}>
      {notice}
    </p>
  ) : null;
  if (!beams.length)
    return (
      <>
        <p style={{ margin: 0, color: "var(--secondary)" }}>
          No agent is waiting on you.
        </p>
        {said}
      </>
    );
  return (
    <>
      <ul
        style={{
          listStyle: "none",
          margin: 0,
          padding: 0,
          display: "grid",
          gap: 2,
        }}
      >
        {beams.map((beam) => {
          const picked = beam.key === open;
          return (
            <li key={beam.key} style={{ display: "flex", minWidth: 0 }}>
              <button
                type="button"
                aria-pressed={picked}
                onClick={() => onSelect(beam.key)}
                style={{
                  flex: 1,
                  minWidth: 0,
                  display: "grid",
                  gridTemplateColumns: "10px minmax(0, 1fr)",
                  gap: 8,
                  padding: 6,
                  textAlign: "left",
                  font: "inherit",
                  color: "inherit",
                  background: picked ? "var(--line)" : "none",
                  border: 0,
                  borderLeft: `2px solid ${picked ? waiting : "transparent"}`,
                  cursor: "pointer",
                }}
              >
                <span
                  role="img"
                  aria-label={beam.holding ? "Holding" : "Still working"}
                  style={{
                    width: 8,
                    height: 8,
                    marginTop: 4,
                    borderRadius: 4,
                    background: beam.holding ? waiting : "none",
                    boxShadow: beam.holding
                      ? undefined
                      : `inset 0 0 0 1.5px ${waiting}`,
                  }}
                />
                <span style={{ minWidth: 0 }}>
                  <span style={clip}>{beam.asker} asks</span>
                  <small style={{ ...clip, color: "var(--secondary)" }}>
                    {Beams.meta(beam, now)}
                  </small>
                  <span style={{ ...clip, color: "var(--secondary)" }}>
                    {beam.question}
                  </span>
                </span>
              </button>
              {onClear ? (
                <button
                  type="button"
                  aria-label={`Clear ${beam.asker} asks`}
                  title="Take it off the list without answering"
                  onClick={() => onClear(beam.key)}
                  style={clearButton}
                >
                  Clear
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
      {said}
    </>
  );
}
