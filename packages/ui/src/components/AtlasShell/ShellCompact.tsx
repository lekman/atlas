import type { Dataset } from "@atlas/core";
import type { World } from "@atlas/worlds";

import type { LogEntry } from "../../useAtlasMap";
import { LogPanel } from "../LogPanel";
import { NeedsYouList } from "../NeedsYouList";

/** What the compact pane below the small map takes. */
export interface ShellCompactProps {
  dataset: Dataset;
  world: World;
  /** The log, newest first. */
  entries: readonly LogEntry[];
  /** The moment the log counts its last 24 hours back from. */
  now?: Date;
  /** A record was picked from the needs-you list. */
  onSelect(id: string): void;
  /** Open the full view was pressed. */
  onOpenFull(): void;
}

/** The compact pane below the small map: needs-you, the latest log lines, and a way into the full view. */
export function ShellCompact(props: ShellCompactProps) {
  const { world } = props;
  return (
    <div className="atlas-compact">
      <NeedsYouList
        dataset={props.dataset}
        world={world}
        onSelect={props.onSelect}
      />
      <LogPanel
        entries={props.entries}
        world={world}
        variant="preview"
        now={props.now}
      />
      <button
        type="button"
        className="atlas-button atlas-open-full"
        onClick={props.onOpenFull}
      >
        Open the full {world.name} view
      </button>
    </div>
  );
}
