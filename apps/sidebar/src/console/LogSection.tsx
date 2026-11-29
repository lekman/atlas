import { LogList } from "@atlas/ui/console";
import { formatAgo } from "@atlas/ui/sidebar";

import type { ConsoleState } from "./useConsole";

/** What the Log draws from. */
export interface LogSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/**
 * The Log: four weeks of finished tasks. A stored copy says how old it is,
 * and a read that fails or goes unanswered says why.
 */
export function LogSection({ state }: LogSectionProps) {
  const { log, scope } = state;
  return (
    <LogList
      view={log.view}
      onViewChange={log.setView}
      items={log.items}
      note={log.note}
      copyFrom={
        !log.feed.live && log.feed.data?.fetchedAt
          ? formatAgo(new Date(log.feed.data.fetchedAt), state.now)
          : null
      }
      systemName={state.systemName}
      scope={scope.scope}
      onScope={() => scope.setPicking(true)}
      mondayPrefix={state.mondayPrefix}
      now={state.now}
    />
  );
}
