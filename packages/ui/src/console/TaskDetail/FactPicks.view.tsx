import { VALUE_TEXT } from "../../sidebar/worklist/model";
import { SavingSelect } from "./SavingSelect.view";
import { databaseStateOf } from "./task-detail";
import {
  DATABASE_STATE_WORDS,
  EFFORT_CHOICES,
  VALUE_CHOICES,
  type DatabaseState,
  type GradeChange,
  type TaskDetailProps,
} from "./types";

/** What the Status fact draws from. */
export type StatusPickProps = Pick<
  TaskDetailProps,
  "task" | "onDone" | "onState"
> & {
  /** The status in words, for a task whose state cannot be set here. */
  statusWord: string;
};

const STATE_OPTIONS = (
  Object.keys(DATABASE_STATE_WORDS) as DatabaseState[]
).map((state) => ({ value: state, label: DATABASE_STATE_WORDS[state] }));

const VALUE_OPTIONS = [
  { value: "", label: "Value not set" },
  ...VALUE_CHOICES.map((v) => ({
    value: v,
    label: `${VALUE_TEXT[v]} value`.replace(/^./, (c) => c.toUpperCase()),
  })),
];

const EFFORT_OPTIONS = [
  { value: "", label: "Effort not set" },
  ...EFFORT_CHOICES.map((v) => ({ value: v, label: v })),
];

const setOrNone = (value: string) => (value ? "set" : "none");

/**
 * The task's status. A database task sets any state from a dropdown (Done
 * is a state); a Dashboard.md task can only be marked done; a task that is
 * done, or a database task without a way to save, shows it in words.
 */
export function StatusPick({
  task,
  onDone,
  onState,
  statusWord,
}: StatusPickProps) {
  const fromDatabase = Boolean(task.ref?.startsWith("db:"));
  if (fromDatabase && onState)
    return (
      <SavingSelect
        label="Status"
        value={databaseStateOf(task)}
        options={STATE_OPTIONS}
        tone={(state) => state}
        onSave={(state) => onState(task, state as DatabaseState)}
      />
    );
  if (task.done || fromDatabase) return <>{statusWord}</>;
  return (
    <select
      className="console-state"
      aria-label="Status"
      data-state="todo"
      value="open"
      onChange={(e) => e.target.value === "done" && onDone(task)}
    >
      <option value="open">{statusWord}</option>
      <option value="done">Done</option>
    </select>
  );
}

/** What the Grade fact draws from. */
export type GradePicksProps = Pick<TaskDetailProps, "task" | "onAssess">;

/**
 * The task's business value and effort: two dropdowns on a database task,
 * otherwise words, or Not graded.
 */
export function GradePicks({ task, onAssess }: GradePicksProps) {
  if (!task.ref?.startsWith("db:") || !onAssess)
    return (
      <>
        {[
          task.value ? `${VALUE_TEXT[task.value] ?? task.value} value` : null,
          task.effort ?? null,
        ]
          .filter(Boolean)
          .join(" · ") || "Not graded"}
      </>
    );
  return (
    <span className="console-grade-picks">
      <SavingSelect
        label="Value"
        value={task.value ?? ""}
        options={VALUE_OPTIONS}
        tone={setOrNone}
        onSave={(v) =>
          onAssess(task, { value: (v || null) as GradeChange["value"] })
        }
      />
      <SavingSelect
        label="Effort"
        value={task.effort ?? ""}
        options={EFFORT_OPTIONS}
        tone={setOrNone}
        onSave={(v) =>
          onAssess(task, { effort: (v || null) as GradeChange["effort"] })
        }
      />
    </span>
  );
}
