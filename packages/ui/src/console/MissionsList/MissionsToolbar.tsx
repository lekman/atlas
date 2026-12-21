import { type MissionsView, type Range, rangeNames, ranges } from "../missions";
import { SegmentedSwitch } from "../SegmentedSwitch";
import { type SavedView, savedViewNames, savedViews } from "./saved-views";

/** The saved filter, range and view the Missions list shows, and where a change goes. */
export interface MissionsToolbarProps {
  saved: SavedView;
  onSaved(saved: SavedView): void;
  range: Range;
  view: MissionsView;
  onRangeChange(range: Range): void;
  onViewChange(view: MissionsView): void;
}

const viewOptions: ReadonlyArray<{ value: MissionsView; name: string }> = [
  { value: "list", name: "List" },
  { value: "grid", name: "Grid" },
];

/**
 * The Missions switches: the saved filter (today's order, waiting on me,
 * all open), the range (today, tomorrow, backlog) for all open only, and
 * the view (list or grid).
 */
export function MissionsToolbar({
  saved,
  onSaved,
  range,
  view,
  onRangeChange,
  onViewChange,
}: MissionsToolbarProps) {
  return (
    <div className="console-toolbar">
      <SegmentedSwitch
        label="Saved filter"
        options={savedViews.map((value) => ({
          value,
          name: savedViewNames[value],
        }))}
        value={saved}
        onChange={onSaved}
      />
      {saved === "open" ? (
        <SegmentedSwitch
          label="Range"
          options={ranges.map((value) => ({ value, name: rangeNames[value] }))}
          value={range}
          onChange={onRangeChange}
        />
      ) : null}
      <SegmentedSwitch
        label="View"
        options={viewOptions}
        value={view}
        onChange={onViewChange}
      />
    </div>
  );
}
