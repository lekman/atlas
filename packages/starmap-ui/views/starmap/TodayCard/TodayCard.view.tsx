import { type DayStates, type DayView, DayWords } from "../day";
import { HudShape } from "../hud";

/** Props of the Today card. */
export type TodayCardProps = Readonly<{
  /** The brief's load and order for the day. */
  brief: NonNullable<DayView["brief"]>;
  /** Each task's state in the task database now, so a task done since the brief shows it. */
  states: DayStates;
  /** A client's name, by its id. */
  clientName(clientId: string): string;
  /** Called with a task's id when it is picked, to show its system. */
  onSelect(taskId: string): void;
  /** Whether a client's tasks can be picked; a task that cannot shows as plain text. Every client can without it. */
  canSelect?(clientId: string): boolean;
}>;

const pick = {
  display: "grid",
  gap: 2,
  width: "100%",
  minHeight: 24,
  padding: "4px 0",
  textAlign: "left",
  color: "var(--hud-text)",
  font: "inherit",
  background: "none",
  border: 0,
  cursor: "pointer",
} as const;

/**
 * Today's work in the order the morning brief chose, under the day's load:
 * the verdict and the effort planned against a usual day of the weekday, in
 * ore. The order is the brief's judgement and changes only when the brief
 * runs again; each task's state comes live from the task database, so a
 * task done or dropped since says so at once. Picking a task shows its
 * system; a task whose client has no system on the map is plain text. No status hue is used: the load is a judgement, not a status.
 */
export function TodayCard({
  brief,
  states,
  clientName,
  onSelect,
  canSelect = () => true,
}: TodayCardProps) {
  const { load } = brief;
  return (
    <section
      aria-label="Today's order"
      style={{
        ...HudShape.box(12),
        width: "min(280px, 100%)",
        padding: "10px 14px 12px",
        pointerEvents: "auto",
      }}
    >
      <h2 style={{ ...HudShape.title, margin: 0 }}>Today</h2>
      <p style={{ margin: "6px 0 0", display: "grid", gap: 1 }}>
        <span style={HudShape.figure}>
          {DayWords.verdict(load.verdict)}
          <span style={HudShape.quiet}>
            {" · "}
            {DayWords.load(load.planned, load.capacity)}
          </span>
        </span>
        <span style={{ ...HudShape.quiet, fontSize: 12 }}>{load.reason}</span>
      </p>
      {brief.planned.length === 0 ? (
        <p style={{ margin: "8px 0 0", ...HudShape.quiet }}>
          Nothing is planned for today.
        </p>
      ) : (
        <ol
          style={{
            ...HudShape.rule,
            listStyle: "none",
            margin: "8px 0 0",
            padding: "4px 0 0",
          }}
        >
          {brief.planned.map((task) => {
            const since = DayWords.since(task, states);
            const closed = ["Done", "Dropped", "Closed"].includes(since ?? "");
            const words = (
              <>
                <span
                  style={{
                    textDecoration: closed ? "line-through" : "none",
                    color: closed ? "var(--hud-label)" : "var(--hud-text)",
                  }}
                >
                  <span style={HudShape.quiet}>{task.position}. </span>
                  {task.title}
                </span>
                <span style={HudShape.dense}>
                  {clientName(task.clientId)} · {task.value} XP ·{" "}
                  {task.effortSize} ore
                  {since ? ` · ${since}` : ""}
                </span>
              </>
            );
            return (
              <li key={task.id}>
                {canSelect(task.clientId) ? (
                  <button
                    type="button"
                    title={task.why}
                    onClick={() => onSelect(task.id)}
                    style={pick}
                  >
                    {words}
                  </button>
                ) : (
                  <div title={task.why} style={{ ...pick, cursor: "default" }}>
                    {words}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
