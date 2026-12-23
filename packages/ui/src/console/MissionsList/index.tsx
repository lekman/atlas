// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { WorkItem } from "../../sidebar/worklist/model";
import { groupBySystem, ungradedCount } from "../missions";
import { MissionsHeading } from "./MissionsHeading";
import { MissionsSearch } from "./MissionsSearch";
import { MissionsTaskRow } from "./MissionsTaskRow";
import { MissionsTasks } from "./MissionsTasks";
import { MissionsListRules } from "./missions-list";
import { SavedViews } from "./saved-views";
import type { MissionsListProps } from "./types";

export { matchesQuery, taskKey } from "./missions-list";
export {
  type OrderPlace,
  type SavedView,
  SavedViews,
  savedViewNames,
  savedViews,
} from "./saved-views";
export type {
  MissionsFilter,
  MissionsListProps,
  TriageButtonState,
} from "./types";

/**
 * The Missions list: the saved filter, range, view, today's scope and the
 * Triage button, then a search box and the filter menu, then the tasks by
 * system (each group can fold) or in the four Covey quadrants. Today's
 * order keeps the brief's order in the list, with each task's place and
 * reason under it; an ask that waits on the reader has Done. The search
 * and the filter work the same in every saved filter.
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
  saved = "open",
  onSaved = () => undefined,
  brief = null,
  states = {},
  waiting = [],
  answering = [],
  onDoneAsk,
  completing = null,
  strip = null,
}: MissionsListProps) {
  const order = SavedViews.orderOf(brief, states);
  const scoped = (list: readonly WorkItem[]) =>
    scope ? list.filter((t) => t.customer === scope) : list;
  const inScope = scoped(items);
  const sources = { items: inScope, range, today, tomorrow, order };
  const inRange = SavedViews.tasks(saved, {
    ...sources,
    waiting: scoped(waiting),
  });
  const shown = saved === "order" ? { done: true, waiting: true } : filter;
  const tasks = MissionsListRules.visible(inRange, shown, query, systemName);
  const groups = groupBySystem(tasks);
  const asks = new Set(waiting.map((t) => t.ref));
  const row = (task: WorkItem) => (
    <MissionsTaskRow
      key={MissionsListRules.taskKey(task)}
      task={task}
      saved={saved}
      order={order}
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
        saved={saved}
        onSaved={onSaved}
        range={range}
        view={view}
        onRangeChange={onRangeChange}
        onViewChange={onViewChange}
        dayScope={MissionsListRules.dayScope(
          saved,
          inScope,
          range,
          today,
          tomorrow,
        )}
      >
        {strip}
      </MissionsHeading>
      <MissionsSearch
        query={query}
        filter={filter}
        counts={MissionsListRules.counts(inRange)}
        view={view}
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
        ordered={saved === "order"}
        empty={SavedViews.empty(saved, order)}
        folded={folded}
        systemName={systemName}
        row={row}
        onFold={onFold}
      />
    </div>
  );
}
