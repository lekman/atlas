// biome-ignore-all lint/a11y/useSemanticElements: baseline in architecture.json
import { ConsoleMenu } from "../ConsoleMenu";
import { rangeNames } from "../missions";
import type { TaskDetailProps } from "./types";

/** What the task's actions draw from and report. */
export type DetailActionsProps = Pick<
  TaskDetailProps,
  | "task"
  | "moves"
  | "commanderBusy"
  | "onMove"
  | "onStatus"
  | "onExecute"
  | "onCopyReference"
>;

/**
 * The task's actions, at the top right of a wide pane and under the title
 * on a narrow one: Move, Status, Execute and Copy reference. Status and
 * Execute are off while a Commander request about the task is open.
 */
export function DetailActions({
  task,
  moves,
  commanderBusy,
  onMove,
  onStatus,
  onExecute,
  onCopyReference,
}: DetailActionsProps) {
  const busy = Boolean(commanderBusy);
  return (
    <div
      className="console-detail-actions"
      role="group"
      aria-label="Task actions"
    >
      <ConsoleMenu
        label="Move"
        name={task.title}
        buttonClassName="console-secondary"
        items={moves.map((to) => ({
          label: rangeNames[to],
          onSelect: () => onMove(task, to),
        }))}
      />
      <button
        type="button"
        className="console-secondary"
        aria-disabled={busy || undefined}
        title={commanderBusy ?? "Ask the owner where this stands"}
        onClick={() => !busy && onStatus(task)}
      >
        Status
      </button>
      <button
        type="button"
        className="console-secondary"
        aria-disabled={busy || undefined}
        title={commanderBusy ?? "Dispatch to the owner"}
        onClick={() => !busy && onExecute(task)}
      >
        Execute
      </button>
      <button
        type="button"
        className="console-secondary"
        onClick={() => onCopyReference(task)}
      >
        Copy reference
      </button>
    </div>
  );
}
