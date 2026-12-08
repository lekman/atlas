import {
  MondayList,
  RequestLine,
  RowButton,
  type MondayItem,
} from "@atlas/ui/sidebar";

import type { SidebarTracker } from "./config";
import { Failure } from "./failure";
import type { SidebarState } from "./useSidebar";

/**
 * A Monday item's button: to its task in the worklist when there is one,
 * else to plan it with Commander, which is off while that request is open.
 */
function MondayAction({
  s,
  tracker,
  item,
}: {
  s: SidebarState;
  tracker: SidebarTracker;
  item: MondayItem;
}) {
  const { key } = item;
  if (!key) return null;
  const task = s.workItems?.find((t) => t.key === key && !t.meeting);
  if (task)
    return (
      <RowButton
        icon="arrow"
        label={`Open the task for ${key} in the worklist`}
        title="Open the task in the worklist"
        onClick={() => s.showInWorklist(task)}
      />
    );
  const pending = Boolean(s.commander.open(`monday:${key}`));
  return (
    <RowButton
      icon="send"
      label={
        pending ? `Commander is planning ${key}` : `Plan ${key} with Commander`
      }
      title={
        pending
          ? "Commander is planning this"
          : "Plan with Commander: it becomes a task with a details page, a test plan and a priority, or is refused with the reason"
      }
      disabled={pending}
      onClick={() => {
        s.commander
          .planTracker({
            system: "monday",
            key,
            title: item.name,
            customer: tracker.client,
            url: item.url,
            status: item.status,
            priority: item.priority,
          })
          .catch((error: unknown) =>
            console.warn(
              "commander: the plan request was not sent",
              Failure.code(error),
            ),
          );
      }}
    />
  );
}

/**
 * The Monday tab: the operator's items on the board, each with a button to
 * its task or to plan it, and Commander's last request for an item that
 * has no task yet.
 */
export function MondayTab({
  s,
  tracker,
}: {
  s: SidebarState;
  tracker: SidebarTracker;
}) {
  const { monday, now } = s;
  return (
    <MondayList
      title={`${s.clientOf(tracker.client).name} · ${tracker.title ?? "Monday, assigned to me"}`}
      page={monday.data}
      error={monday.error}
      updatedAt={monday.updatedAt}
      now={now}
      rowAction={(item) =>
        // A row without a key has no button, so it keeps its plain look.
        item.key ? <MondayAction s={s} tracker={tracker} item={item} /> : null
      }
      rowStatus={(item) =>
        item.key &&
        !s.workItems?.some((t) => t.key === item.key && !t.meeting) ? (
          <RequestLine
            request={s.commander.latest(`monday:${item.key}`)}
            now={now}
          />
        ) : null
      }
    />
  );
}
