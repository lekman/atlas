// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { Band } from "@atlas/ui/sidebar";
import { useState } from "react";

import { KEYS, load, loadSet, save, saveSet } from "./storage";
import { planFolds } from "./worklist";

/** The worklist's kept choices: its band, its folds, and which tasks show. */
export interface WorklistChoices {
  /** The band shown: today, tomorrow or the backlog. */
  band: Band;
  /** Shows a band and keeps the choice. */
  showBand: (band: Band) => void;
  /** Shows a band from its tab; the first visit to the backlog folds each client. */
  chooseBand: (band: Band) => void;
  /** The worklist's folded groups. */
  workFolded: ReadonlySet<string>;
  /** Sets the folded groups and keeps them. */
  fold: (next: Set<string>) => void;
  /** Folds or unfolds one group. */
  toggleFold: (key: string) => void;
  /** Whether done tasks show. */
  showDone: boolean;
  /** Shows or hides done tasks. */
  toggleDone: () => void;
  /** Whether approved and merged tasks show. */
  showWaiting: boolean;
  /** Shows or hides approved and merged tasks. */
  toggleWaiting: () => void;
}

/**
 * The worklist's choices that last between visits, read from and saved
 * under the previous page's keys. `clientKeys` are the clients the first
 * visit to the backlog folds.
 */
export function useWorklistChoices(
  clientKeys: readonly string[],
): WorklistChoices {
  const [band, setBand] = useState<Band>(
    () =>
      (load(KEYS.band, (v) =>
        ["today", "tomorrow", "backlog"].includes(v),
      ) as Band | null) ?? "today",
  );
  const [workFolded, setWorkFolded] = useState(() =>
    loadSet(KEYS.worklistFolded),
  );
  const [showDone, setShowDone] = useState(
    () => load(KEYS.showDone, () => true) === "1",
  );
  const [showWaiting, setShowWaiting] = useState(
    () => load(KEYS.showWaiting, () => true) !== "0",
  );
  const fold = (next: Set<string>) => {
    setWorkFolded(next);
    saveSet(KEYS.worklistFolded, next);
  };
  const showBand = (b: Band) => {
    setBand(b);
    save(KEYS.band, b);
  };
  return {
    band,
    showBand,
    chooseBand: (b) => {
      showBand(b);
      // The first visit to the backlog opens its quadrants with each client closed.
      if (b === "backlog" && load(KEYS.planInit, (v) => v === "1") !== "1") {
        save(KEYS.planInit, "1");
        fold(planFolds(workFolded, clientKeys));
      }
    },
    workFolded,
    fold,
    toggleFold: (key) => {
      const next = new Set(workFolded);
      if (!next.delete(key)) next.add(key);
      fold(next);
    },
    showDone,
    toggleDone: () => {
      setShowDone(!showDone);
      save(KEYS.showDone, showDone ? "0" : "1");
    },
    showWaiting,
    toggleWaiting: () => {
      setShowWaiting(!showWaiting);
      save(KEYS.showWaiting, showWaiting ? "0" : "1");
    },
  };
}
