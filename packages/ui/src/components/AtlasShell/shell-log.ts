import type { Dataset, ItemLogEntry } from "@atlas/core";
import type { World } from "@atlas/worlds";
import { useEffect, useMemo, useState } from "react";

import { recordedEntries } from "../../recordLog";
import type { AtlasMap, LogEntry } from "../../useAtlasMap";
import type { LogSubject } from "../LogPanel";
import { ShellRecords } from "./shell-records";
import type { AtlasShellProps } from "./types";

/** What the log needs from the shell. */
interface LogInput {
  props: AtlasShellProps;
  world: World;
  /** The live map: its dataset with every event applied, and its log, newest first. */
  map: Pick<AtlasMap, "dataset" | "log">;
  selected: string | null;
  /** On a phone the log shows every event and has no subject. */
  isPhone: boolean;
}

/** What the log panel shows. */
export interface ShellLogState {
  /** Every event this view has, live and from before it opened. */
  entries: LogEntry[];
  /** The selected record and its log, on the full map. */
  subject: LogSubject | null;
  showingAllEvents: boolean;
  setShowingAllEvents(showing: boolean): void;
}

/** The log: every event, and with a record selected on the full map, that record's log. */
export class ShellLog {
  /** The log's entries and subject. Show All Events resets with each new selection. */
  static use(input: LogInput): ShellLogState {
    const { dataset: givenDataset, pastEvents, loadItemLog } = input.props;
    const recorded = useMemo(
      () => recordedEntries(givenDataset, pastEvents ?? []),
      [givenDataset, pastEvents],
    );
    const entries = useMemo(
      () => [...input.map.log, ...recorded],
      [input.map.log, recorded],
    );
    const itemLog = ShellLog.useItemLog(
      ShellRecords.itemId(input.map.dataset, input.selected),
      loadItemLog,
      givenDataset,
    );
    const [showingAllEvents, setShowingAllEvents] = useState(false);
    useEffect(() => setShowingAllEvents(false), [input.selected]);
    const subject = input.isPhone
      ? null
      : ShellRecords.subject({
          world: input.world,
          dataset: input.map.dataset,
          selected: input.selected,
          entries,
          ...(itemLog ? { itemLog } : {}),
        });
    return { entries, subject, showingAllEvents, setShowingAllEvents };
  }

  /**
   * A backlog item's log from the task database, read when the item is
   * selected and again when the dataset is replaced. A failed read is
   * logged, and keeps what was shown for the same item.
   */
  static useItemLog(
    itemId: string | null,
    load: AtlasShellProps["loadItemLog"],
    dataset: Dataset,
  ): readonly ItemLogEntry[] | undefined {
    const [itemLog, setItemLog] = useState<{
      id: string;
      entries: readonly ItemLogEntry[];
    } | null>(null);
    useEffect(() => {
      if (!itemId || !load) return;
      let current = true;
      load(itemId)
        .then((entries) => {
          if (current) setItemLog({ id: itemId, entries });
        })
        .catch((error: unknown) => {
          console.warn(`Atlas could not read the log of ${itemId}`, error);
          if (current)
            setItemLog((shown) =>
              shown?.id === itemId ? shown : { id: itemId, entries: [] },
            );
        });
      return () => {
        current = false;
      };
    }, [itemId, load, dataset]);
    return itemLog && itemLog.id === itemId ? itemLog.entries : undefined;
  }
}
