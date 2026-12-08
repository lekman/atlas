import type { Runtime } from "@atlas/runtime";
import { useMemo } from "react";

import type { SidebarConfig } from "../config";
import { dayKey } from "../day";
import { useCommander } from "../useCommander";
import { useNow } from "../useNow";
import { usePreferences } from "../usePreferences";
import { useTaskActions } from "../useTaskActions";
import { useWorklist } from "../useWorklist";
import { relayStateOf } from "./relay";
import { useAskDone } from "./useAskDone";

/**
 * What every section of the console shares: the time and the day keys, the
 * worklist and its task actions, Done on an ask, the Commander inbox, the
 * relay, the sound and look preferences, and the clients' names.
 * `fixedNow` fixes the time, for tests and stories.
 */
export function useConsoleCore(
  runtime: Runtime,
  config: SidebarConfig,
  fixedNow?: Date,
) {
  const now = useNow(fixedNow);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const worklist = useWorklist(runtime, now);
  const prefs = usePreferences();
  const commander = useCommander(runtime, config.inbox);
  const actions = useTaskActions(runtime, commander, worklist.apply);
  const askDone = useAskDone(actions, commander);
  const names = useMemo(
    () => new Map(config.clients.map((c) => [c.key, c.name])),
    [config],
  );
  return {
    runtime,
    config,
    now,
    today: dayKey(now),
    tomorrow: dayKey(tomorrow),
    worklist,
    prefs,
    commander,
    actions,
    askDone,
    /** The worklist's items; empty until it answers. */
    items: worklist.doc?.items ?? [],
    relay: relayStateOf(worklist.liveAt, Object.values(commander.records)),
    /** A client's name from its key, or the key when it has none. */
    systemName: (key: string) => names.get(key) ?? key,
    /** The prefix of the Monday board's keys, when there is a board. */
    mondayPrefix: config.trackers.find((t) => t.monday)?.monday?.keyPrefix,
  };
}
