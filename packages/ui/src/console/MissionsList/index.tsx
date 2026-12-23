// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { WorkItem } from "../../sidebar/worklist/model";
import { groupBySystem, ungradedCount } from "../missions";
import { MissionsHeading } from "./MissionsHeading";
import { MissionsSearch } from "./MissionsSearch";
import { MissionsTaskRow } from "./MissionsTaskRow";
import { MissionsTasks } from "./MissionsTasks";
import { MissionsListRules } from "./missions-list";
import { TodayOrder } from "./today-order";
import type { MissionsListProps } from "./types";

export { matchesQuery, taskKey } from "./missions-list";
export { TodayOrder } from "./today-order";
export type {
  MissionsFilter,
  MissionsListProps,
  TriageButtonState,
} from "./types";

/**
 * The Missions list: the Triage button, the pane switch and the day, the
 * range, view and the range's scope, then a search box and the filter
 * menu, then the tasks by system (each group can fold) or in the four
 * Covey quadrants. Today keeps the order the morning brief computed; a
 * task that waits on the reader has Done. Done tasks show with the filter.
 */
export function MissionsList({
  items,
  today,
  tomorrow,
  range,
  view,
  scope,
  query = "",
  filter = { done: false, waiting: false },
  folded = new Set(),
  selectedKey = null,
  systemName,
  mondayPrefix,
  actionsFor = () => [],
  actionsFooterFor = () => undefined,
  onRangeChange,
  onViewChange,
  onScope,
  onTriage,
  onTriageCancel,
  triage = "send",
  onSelect,
  onQuery,
  onFilter,
  onFold,
  brief = null,
  waiting = [],
  answering = [],
  onDoneAsk,
  completing = null,
  strip = null,
}: MissionsListProps) {
  const scoped = (list: readonly WorkItem[]) =>
    scope ? list.filter((t) => t.customer === scope) : list;
  const inScope = scoped(items);
  const inRange = TodayOrder.tasks(inScope, range, today, tomorrow, brief);
  const tasks = MissionsListRules.visible(inRange, filter, query, systemName);
  const flat = range === "today" && Boolean(brief);
  const groups = groupBySystem(tasks);
  const asks = new Set(waiting.map((t) => t.ref));
  const row = (task: WorkItem) => (
    <MissionsTaskRow
      key={MissionsListRules.taskKey(task)}
      task={task}
      asks={asks}
      answering={answering}
      selectedKey={selectedKey}
      mondayPrefix={mondayPrefix}
      actionsFor={actionsFor}
      actionsFooterFor={actionsFooterFor}
      onSelect={onSelect}
      onDoneAsk={onDoneAsk}
      completing={completing}
    />
  );

  return (
    <div className="console-missions">
      <MissionsHeading
        scopeName={scope ? systemName(scope) : null}
        onScope={onScope}
        triage={triage}
        ungraded={ungradedCount(inScope)}
        onTriage={onTriage}
        {...(onTriageCancel ? { onTriageCancel } : {})}
        range={range}
        view={view}
        onRangeChange={onRangeChange}
        onViewChange={onViewChange}
        dayScope={MissionsListRules.dayScope(inScope, range, today, tomorrow)}
      >
        {strip}
      </MissionsHeading>
      <MissionsSearch
        query={query}
        filter={filter}
        counts={MissionsListRules.counts(inRange)}
        view={view}
        flat={flat}
        systems={groups.map((g) => g.system)}
        onQuery={onQuery}
        onFilter={onFilter}
        onFold={onFold}
      />
      <MissionsTasks
        range={range}
        view={view}
        inRange={inRange.length}
        tasks={tasks}
        groups={groups}
        ordered={flat}
        empty=""
        folded={folded}
        systemName={systemName}
        row={row}
        onFold={onFold}
      />
    </div>
  );
}
