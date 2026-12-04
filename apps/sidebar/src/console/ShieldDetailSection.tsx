import {
  networkFor,
  ShieldDetail,
  shieldRows,
  type ShieldRow,
} from "@atlas/ui/console";

import type { ConsoleState } from "./useConsole";

/** What the open Shields row draws from. */
export interface ShieldDetailSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
  /** The row open in Shields, as it was picked. */
  shield: ShieldRow;
}

/**
 * The host, the relay or the integration open in Shields, with its latest
 * figures: the row is drawn again from the current reads, so it never
 * shows the figures it was opened with.
 */
export function ShieldDetailSection({
  state,
  shield,
}: ShieldDetailSectionProps) {
  const { shields, worklist } = state;
  return (
    <ShieldDetail
      row={shieldRows(shields.data).find((r) => r.id === shield.id) ?? shield}
      host={shields.hosts.data?.hosts.find(
        (h) => `host:${h.host}` === shield.id,
      )}
      network={networkFor(shields.network.data, shield.name)}
      hostsLive={shields.hosts.live}
      hostsStoredAt={shields.storedAt}
      relay={state.relay}
      liveAt={worklist.liveAt}
      syncedAt={worklist.doc?.syncedAt ?? null}
      integration={shields.integrations.find(
        (i) => `integration:${i.id}` === shield.id,
      )}
      now={state.now}
    />
  );
}
