// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { ActionMenu, type MenuAction, type WorkItem } from "@atlas/ui/sidebar";

import { Failure } from "./failure";
import { otherBands, PENDING_NOTE } from "./moves";
import type { SidebarState } from "./useSidebar";

/**
 * A task's menu in the worklist: copy its reference, mark it done, move it
 * to another band, or ask Commander for its status or to execute it. The
 * Commander actions are off while a request for the task is open.
 */
export function RowMenu({ s, t }: { s: SidebarState; t: WorkItem }) {
  const { actions, commander } = s;
  const open = Boolean(commander.open(t.ref));
  const items: MenuAction[] = [
    {
      label: "Copy reference",
      icon: "clip",
      hint: undefined,
      onSelect: () => {
        s.copyReference(t).catch((error: unknown) =>
          console.warn(
            "copy: the reference was not copied",
            Failure.code(error),
          ),
        );
      },
    },
    {
      label: "Done",
      divider: true,
      onSelect: () => actions.act(t, "task_done"),
    },
    ...otherBands(t).map((b) => ({
      label: `Move to ${b[0]!.toUpperCase()}${b.slice(1)}`,
      onSelect: () => actions.act(t, "task_move", { to: b }),
    })),
    {
      label: "Status",
      divider: true,
      disabled: open,
      onSelect: () => commander.send(t, "status"),
    },
    {
      label: "Execute",
      disabled: open,
      onSelect: () => commander.send(t, "execute"),
    },
  ];
  return (
    <ActionMenu
      what={t.title}
      actions={items}
      footer={open ? `${PENDING_NOTE}.` : undefined}
    />
  );
}
