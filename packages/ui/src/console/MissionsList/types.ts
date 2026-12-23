import type { DayStates, DayView } from "@atlas/starmap-ui";
import type { ReactNode } from "react";
import type { WorkItem } from "../../sidebar/worklist/model";
import type { MenuItem } from "../ConsoleMenu";
import type { MissionsView, Range } from "../missions";
import type { SavedView } from "./saved-views";

/** What the filter menu shows or hides. Both start off, as in the sidebar. */
export interface MissionsFilter {
  /** Show done tasks. */
  done: boolean;
  /** Show tasks waiting on a merge or a release (approved or merged). */
  waiting: boolean;
}

/**
 * Where triage stands: `send` asks Commander, `pending` waits for its
 * suggestions, `ready` opens the Triage pane with them, `failed` says the
 * last request failed or got no answer in time and asks again, `none` has
 * nothing to triage. Pending and none disable the button.
 */
export type TriageButtonState =
  | "send"
  | "pending"
  | "ready"
  | "failed"
  | "none";

/** What the Missions list shows, and where it reports the reader's choices. */
export interface MissionsListProps {
  /** Every worklist item; the range picks from them. */
  items: readonly WorkItem[];
  /** Today and tomorrow as YYYY-MM-DD in the reader's time zone. */
  today: string;
  tomorrow: string;
  range: Range;
  view: MissionsView;
  /** The system the list is narrowed to, or null for all. */
  scope: string | null;
  /** The words in the search box. */
  query?: string;
  filter?: MissionsFilter;
  /** Systems whose group is folded in the list. */
  folded?: ReadonlySet<string>;
  /** The task open in the detail, by ref or title. */
  selectedKey?: string | null;
  systemName(system: string): string;
  /** The monday.com key prefix, to tell its keys from Jira's. */
  mondayPrefix?: string;
  /** A task's Actions menu; none shows no menu. */
  actionsFor?(task: WorkItem): readonly MenuItem[];
  /** A line under a task's actions, such as why Commander actions are off. */
  actionsFooterFor?(task: WorkItem): string | undefined;
  onRangeChange(range: Range): void;
  onViewChange(view: MissionsView): void;
  onScope(): void;
  onTriage(): void;
  /** Stops waiting for a triage that failed or got no answer. */
  onTriageCancel?(): void;
  /** Where triage stands; see `TriageButtonState`. */
  triage?: TriageButtonState;
  onSelect(task: WorkItem): void;
  onQuery?(query: string): void;
  onFilter?(filter: MissionsFilter): void;
  /** Called with the systems to fold: all of them, or none to expand all. */
  onFold?(folded: ReadonlySet<string>): void;
  /** The saved filter shown: today's order, waiting on me, or all open. All open when left out. */
  saved?: SavedView;
  onSaved?(saved: SavedView): void;
  /** The morning brief, for today's order, or null when it has not run. */
  brief?: DayView["brief"] | null;
  /** Each task's state now, by task id, for where each task of the order stands. */
  states?: DayStates;
  /** The asks that wait on the reader and are tasks. */
  waiting?: readonly WorkItem[];
  /** The refs of the tasks an agent's question waits on; each card says so. */
  answering?: readonly string[];
  /** Called when the reader marks an ask done; each ask's row gets Done. */
  onDoneAsk?(task: WorkItem): void;
  /** The ref of the ask being marked done now, or null; every Done waits while one runs. */
  completing?: string | null;
  /** The day at the top, under the heading: progress, the stand-up and the haul. */
  strip?: ReactNode;
}
