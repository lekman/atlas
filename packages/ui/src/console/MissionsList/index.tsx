import type { WorkItem } from "../../sidebar/worklist/model";
import { DayScopePanel } from "../DayScopePanel";
import { dayScope, groupBySystem, tasksIn, ungradedCount } from "../missions";
import { SectionHeading } from "../SectionHeading";
import { TaskRow } from "../TaskRow";
import { MissionsListRules } from "./missions-list";
import { MissionsSearch } from "./MissionsSearch";
import { MissionsTasks } from "./MissionsTasks";
import { MissionsToolbar } from "./MissionsToolbar";
import { TriageButton } from "./TriageButton";
import type { MissionsListProps } from "./types";

export { matchesQuery, taskKey } from "./missions-list";
export type {
  MissionsFilter,
  MissionsListProps,
  TriageButtonState,
} from "./types";

/**
 * The Missions list: range, view, today's scope and the Triage button,
 * then a search box and the filter menu, then the range's tasks by system
 * (each group can fold) or in the four Covey quadrants.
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
  triage = "send",
  onSelect,
  // biome-ignore lint/suspicious/noEmptyBlockStatements: the next commit makes this callback optional
  onQuery = () => {},
  // biome-ignore lint/suspicious/noEmptyBlockStatements: the next commit makes this callback optional
  onFilter = () => {},
  // biome-ignore lint/suspicious/noEmptyBlockStatements: the next commit makes this callback optional
  onFold = () => {},
}: MissionsListProps) {
  const inScope = scope ? items.filter((t) => t.customer === scope) : items;
  const inRange = tasksIn(inScope, range, today, tomorrow);
  const tasks = MissionsListRules.visible(inRange, filter, query, systemName);
  const groups = groupBySystem(tasks);
  const row = (task: WorkItem) => (
    <TaskRow
      key={MissionsListRules.taskKey(task)}
      task={task}
      selected={MissionsListRules.taskKey(task) === selectedKey}
      mondayPrefix={mondayPrefix}
      actions={actionsFor(task)}
      actionsFooter={actionsFooterFor(task)}
      onSelect={onSelect}
    />
  );

  return (
    <div className="console-missions">
      <SectionHeading
        title="Missions"
        scope={scope ? systemName(scope) : null}
        onScope={onScope}
      >
        <TriageButton
          triage={triage}
          ungraded={ungradedCount(inScope)}
          onTriage={onTriage}
        />
      </SectionHeading>
      <MissionsToolbar
        range={range}
        view={view}
        onRangeChange={onRangeChange}
        onViewChange={onViewChange}
      />
      <DayScopePanel
        scope={dayScope(inScope, range, today, tomorrow)}
        title={MissionsListRules.scopeTitle(range)}
      />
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
        folded={folded}
        systemName={systemName}
        row={row}
        onFold={onFold}
      />
    </div>
  );
}
