import { ConsoleMenu, type MenuItem } from "../ConsoleMenu";
import type { MissionsView } from "../missions";
import type { MissionsFilter } from "./types";

/** What the search box and the filter menu show and report. */
export interface MissionsSearchProps {
  /** The words in the search box. */
  query: string;
  filter: MissionsFilter;
  /** How many of the range's tasks are done, and how many wait on a merge or a release. */
  counts: { done: number; waiting: number };
  /** The grid has no system groups, so folding is off there. */
  view: MissionsView;
  /** True when the list keeps one order with no system groups, as Today does with a brief. */
  flat?: boolean;
  /** The systems shown in the list, for "Collapse to systems". */
  systems: readonly string[];
  onQuery?(query: string): void;
  onFilter?(filter: MissionsFilter): void;
  /** Called with the systems to fold: all of them, or none to expand all. */
  onFold?(folded: ReadonlySet<string>): void;
}

/** The Missions search box and its filter menu: done, waiting, fold and expand. */
export function MissionsSearch({
  query,
  filter,
  counts,
  view,
  flat = false,
  systems,
  onQuery,
  onFilter,
  onFold,
}: MissionsSearchProps) {
  const filterItems: MenuItem[] = [
    {
      label: `Show done (${counts.done})`,
      checked: filter.done,
      onSelect: () => onFilter?.({ ...filter, done: !filter.done }),
    },
    {
      label: `Show approved and merged (${counts.waiting})`,
      checked: filter.waiting,
      hint: "Pull requests waiting for a merge or a release",
      onSelect: () => onFilter?.({ ...filter, waiting: !filter.waiting }),
    },
    {
      label: "Collapse to systems",
      divider: true,
      disabled: view === "grid" || flat,
      hint:
        view === "grid"
          ? "The grid has no system groups"
          : flat
            ? "Today keeps the brief's order, with no system groups"
            : undefined,
      onSelect: () => onFold?.(new Set(systems)),
    },
    {
      label: "Expand all",
      disabled: view === "grid" || flat,
      onSelect: () => onFold?.(new Set()),
    },
  ];
  return (
    <div className="console-search">
      <input
        type="search"
        className="console-search-input"
        aria-label="Search tasks"
        placeholder="Search tasks"
        value={query}
        onChange={(event) => onQuery?.(event.target.value)}
      />
      <ConsoleMenu label="Filter" name="the task list" items={filterItems} />
    </div>
  );
}
