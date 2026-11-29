import type { Runtime } from "@atlas/runtime";
import type { RelayState, ShieldRow } from "@atlas/ui/console";
import { useState } from "react";

import { useHosts } from "../useHosts";
import { useStored } from "../useStored";
import { useSync } from "../useSync";
import type { Worklist } from "../useWorklist";
import { Integrations } from "./integrations";
import { StoredDocuments } from "./stored-documents";
import { useHostNetwork } from "./useHostNetwork";

/**
 * Shields' state: the hosts and their network, the relay, and each
 * integration with its last sync, and the row open. It also keeps the Jira
 * and calendar syncs going, as the sidebar does.
 */
export function useShields(
  runtime: Runtime,
  worklist: Worklist,
  relay: RelayState,
  now: Date,
) {
  const hosts = useHosts(runtime);
  const network = useHostNetwork(runtime);
  const jiraSynced = useStored(runtime, "board/jira", StoredDocuments.syncedAt);
  const eventsSynced = useStored(
    runtime,
    "board/events",
    StoredDocuments.syncedAt,
  );
  useSync(runtime, {
    jira: jiraSynced ?? undefined,
    events: eventsSynced ?? undefined,
  });
  const integrations = Integrations.of({
    worklist: worklist.doc,
    jiraSynced,
    eventsSynced,
    hosts,
  });
  const storedAt = hosts.data?.storedAt ? new Date(hosts.data.storedAt) : null;
  const [selected, setSelected] = useState<ShieldRow | null>(null);
  return {
    hosts,
    network,
    integrations,
    storedAt,
    /** Everything the Shields list and its alert count are drawn from. */
    data: {
      hosts: hosts.data?.hosts ?? null,
      hostsLive: hosts.live,
      hostsStoredAt: storedAt,
      relay,
      integrations,
      network: network.data,
      now,
    },
    selected,
    setSelected,
  };
}
