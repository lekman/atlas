import { type MissionsView, type Range, rangeNames, ranges } from "../missions";
import { SegmentedSwitch } from "../SegmentedSwitch";

/** The range and view the Missions list shows, and where a change goes. */
export interface MissionsToolbarProps {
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
 * The Missions switches: the range (today, tomorrow, backlog) and the
 * view (list or grid).
 */
export function MissionsToolbar({
  range,
  view,
  onRangeChange,
  onViewChange,
}: MissionsToolbarProps) {
  return (
    <div className="console-toolbar">
      <SegmentedSwitch
        label="Range"
        options={ranges.map((value) => ({ value, name: rangeNames[value] }))}
        value={range}
        onChange={onRangeChange}
      />
      <SegmentedSwitch
        label="View"
        options={viewOptions}
        value={view}
        onChange={onViewChange}
      />
    </div>
  );
}
