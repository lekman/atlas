import { SegmentedSwitch } from "../SegmentedSwitch";

/** What Missions shows under its strip: the task list, or one of the day's other views. */
export type MissionsPane = "tasks" | "meetings" | "tickets" | "finance";

/** What the switch between Missions' panes draws from, and what it reports. */
export interface MissionsPaneSwitchProps {
  /** The pane shown now. */
  pane: MissionsPane;
  /** Called with the pane the reader picks. */
  onPane(pane: MissionsPane): void;
  /** Whether a finance pack reached Atlas; without one, Finance is left out. */
  finance: boolean;
}

const NAMES: Record<MissionsPane, string> = {
  tasks: "Tasks",
  meetings: "Meetings",
  tickets: "Tickets",
  finance: "Finance",
};

/**
 * Switches Missions between the task list and the day's other views:
 * the meetings with today's agenda, the trackers' tickets, and the
 * finance pack when one reached Atlas. It is a group of pressed buttons,
 * as the other switches on Missions are.
 */
export function MissionsPaneSwitch({
  pane,
  onPane,
  finance,
}: MissionsPaneSwitchProps) {
  const panes: MissionsPane[] = finance
    ? ["tasks", "meetings", "tickets", "finance"]
    : ["tasks", "meetings", "tickets"];
  return (
    <SegmentedSwitch
      label="Missions pane"
      options={panes.map((value) => ({ value, name: NAMES[value] }))}
      value={pane}
      onChange={onPane}
    />
  );
}
