// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import {
  ItemActions,
  RequestLine,
  type ItemAction,
  type WorkItem,
} from "@atlas/ui/sidebar";

import { MOVES, otherBands, PENDING_NOTE } from "./moves";
import type { Commander } from "./useCommander";
import type { TaskActions } from "./useTaskActions";

/** The task the buttons act on, and the hooks they act through. */
export interface TaskDetailActionsProps {
  /** The task, as the worklist has it now. */
  item: WorkItem;
  now: Date;
  commander: Commander;
  actions: TaskActions;
  /** After Done, once the fresh worklist has the task done or no longer has it. */
  onDone?: () => void;
}

/**
 * The buttons in a task's details: plan, execute and status through
 * Commander, then Done and the moves to other bands, with Commander's last
 * request for the task under them. A done task shows only that it is done.
 */
export function TaskDetailActions({
  item,
  now,
  commander,
  actions,
  onDone,
}: TaskDetailActionsProps) {
  if (item.done) {
    return (
      <div className="dacts">
        <span className="st done">done</span>
      </div>
    );
  }
  const open = Boolean(commander.open(item.ref));
  const busy = actions.busyRef === item.ref;
  const why = PENDING_NOTE.toLowerCase();
  const commanderGroup: ItemAction[] = [
    ...(item.details
      ? []
      : [
          {
            icon: "send" as const,
            label:
              "Plan with Commander: a details page with a test plan, or a refusal with the reason",
            primary: true,
            disabled: open || busy,
            why,
            onSelect: () => commander.plan(item),
          },
        ]),
    {
      icon: "play",
      label: "Execute: dispatch to the owner",
      primary: Boolean(item.details),
      disabled: open || busy,
      why,
      onSelect: () => commander.send(item, "execute"),
    },
    {
      icon: "pulse",
      label: "Status: ask the owner where this stands",
      disabled: open || busy,
      why,
      onSelect: () => commander.send(item, "status"),
    },
  ];
  const taskGroup: ItemAction[] = [
    {
      icon: "check",
      label: "Done",
      disabled: busy,
      onSelect: async () => {
        const fresh = await actions.act(item, "task_done");
        if (fresh && !fresh.items.some((x) => x.ref === item.ref && !x.done))
          onDone?.();
      },
    },
    ...otherBands(item).map((b) => ({
      icon: MOVES[b].icon,
      label: MOVES[b].label,
      disabled: busy,
      onSelect: () => actions.act(item, "task_move", { to: b }),
    })),
  ];
  return (
    <>
      <ItemActions groups={[commanderGroup, taskGroup]} />
      {commander.latest(item.ref) && (
        <div className="dstatus">
          <RequestLine request={commander.latest(item.ref)} now={now} />
        </div>
      )}
    </>
  );
}
