import type { ReactNode } from "react";

import { type DayTask, type DayView, DayWords } from "../day";
import { HudShape } from "../hud";

/** Props of the Day's haul card. */
export type DaysHaulCardProps = Readonly<{
  /** What the evening wrap closed, moved and left with other sessions. */
  wrap: NonNullable<DayView["wrap"]>;
  /** A client's name, by its id. */
  clientName(clientId: string): string;
}>;

/** One list of tasks under its caps label, each with its client and a note. */
function Tasks({
  label,
  tasks,
  note,
  clientName,
}: {
  label: string;
  tasks: readonly DayTask[];
  note(task: DayTask, at: number): string;
  clientName(clientId: string): string;
}): ReactNode {
  if (!tasks.length) return null;
  return (
    <div style={{ ...HudShape.rule, paddingTop: 8 }}>
      <h3 style={{ ...HudShape.label, margin: 0 }}>{label}</h3>
      <ul style={{ listStyle: "none", margin: "4px 0 0", padding: 0 }}>
        {tasks.map((task, at) => (
          <li
            key={task.id}
            style={{ display: "grid", gap: 1, padding: "3px 0" }}
          >
            <span>{task.title}</span>
            <span style={HudShape.dense}>
              {clientName(task.clientId)} · {note(task, at)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * What the day yielded, as the evening wrap counted it: the XP and ore of
 * the tasks done, then the tasks done, moved to another day and held by
 * another session, whether the stand-up's promise was kept, and what to
 * prepare for the next working day. XP and ore are value and effort points.
 */
export function DaysHaulCard({ wrap, clientName }: DaysHaulCardProps) {
  const haul = DayWords.sum(wrap.done);
  return (
    <section
      aria-label="Day's haul"
      style={{
        ...HudShape.box(12),
        display: "grid",
        gap: 8,
        width: "min(280px, 100%)",
        padding: "10px 14px 12px",
        pointerEvents: "auto",
      }}
    >
      <h2 style={{ ...HudShape.title, margin: 0 }}>Day's haul</h2>
      <p style={{ ...HudShape.figure, margin: 0 }}>
        {haul.xp} XP · {haul.ore} ore · {DayWords.doneCount(wrap.done.length)}
      </p>
      {wrap.promiseKept ? (
        <p style={{ margin: 0 }}>
          <span style={HudShape.label}>
            Promise · {DayWords.kept(wrap.promiseKept.answer)}
          </span>
          <br />
          {wrap.promiseKept.evidence}
        </p>
      ) : null}
      <Tasks
        label="Done"
        tasks={wrap.done}
        note={(t) => `${t.value} XP · ${t.effortSize} ore`}
        clientName={clientName}
      />
      <Tasks
        label="Moved"
        tasks={wrap.moved}
        note={(_, at) => `to ${DayWords.day(wrap.moved[at]?.to ?? "")}`}
        clientName={clientName}
      />
      <Tasks
        label="Held by another session"
        tasks={wrap.held}
        note={(_, at) => `held by ${wrap.held[at]?.claimedBy ?? ""}`}
        clientName={clientName}
      />
      {wrap.tomorrow.length ? (
        <div style={{ ...HudShape.rule, paddingTop: 8 }}>
          <h3 style={{ ...HudShape.label, margin: 0 }}>For tomorrow</h3>
          <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
            {wrap.tomorrow.map((line, i) => (
              <li key={`${i}-${line}`}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
