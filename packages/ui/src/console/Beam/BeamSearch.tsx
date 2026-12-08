import { ConsoleMenu } from "../ConsoleMenu";

/** What the Beam search box and its filter menu show and report. */
export interface BeamSearchProps {
  /** The words in the search box. */
  query: string;
  /** How many asks in scope were answered or dismissed. */
  answered: number;
  /** Whether asks already answered or dismissed show too. */
  showAnswered: boolean;
  onQuery?(query: string): void;
  onShowAnswered?(show: boolean): void;
}

/**
 * The Beam search box, and the filter menu that shows answered asks.
 * Without `onQuery` or `onShowAnswered`, typing or picking does nothing.
 */
export function BeamSearch({
  query,
  answered,
  showAnswered,
  onQuery,
  onShowAnswered,
}: BeamSearchProps) {
  return (
    <div className="console-search">
      <input
        type="search"
        className="console-search-input"
        aria-label="Search asks"
        placeholder="Search asks"
        value={query}
        onChange={(event) => onQuery?.(event.target.value)}
      />
      <ConsoleMenu
        label="Filter"
        name="the asks"
        items={[
          {
            label: `Show answered (${answered})`,
            checked: showAnswered,
            hint: "Asks you answered or dismissed, until Commander closes them",
            onSelect: () => onShowAnswered?.(!showAnswered),
          },
        ]}
      />
    </div>
  );
}
