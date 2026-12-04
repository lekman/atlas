import { BeamDetail, beamKey } from "@atlas/ui/console";
import { askReference, DISMISS_CHOICE } from "@atlas/ui/sidebar";

import { copyText } from "../useTaskActions";
import type { BeamRow } from "./beam-rows";
import type { ConsoleState } from "./useConsole";

/** What the open ask draws from. */
export interface BeamDetailSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
  /** The ask open in Beam, with its client. */
  row: BeamRow;
}

/**
 * The ask open in Beam, with its answer form. A Herdr ask cannot be
 * dismissed, only answered in its terminal; a task's ask opens its task.
 */
export function BeamDetailSection({ state, row }: BeamDetailSectionProps) {
  const { beam } = state;
  const { item } = row;
  const key = beamKey(item);
  return (
    <BeamDetail
      key={key}
      item={item}
      clientName={row.client ? state.systemName(row.client) : "Other"}
      operator={beam.operator}
      pending={beam.answering.pending === key}
      failed={beam.answering.failed}
      onSend={(answer) => beam.answering.answer(item, answer)}
      {...(item.kind === "herdr"
        ? {}
        : {
            onDismiss: () =>
              beam.answering.answer(item, { choice: DISMISS_CHOICE }),
          })}
      onCopy={() => void copyText(askReference(item, beam.operator))}
      {...(item.kind === "task" && item.ref
        ? { onOpenTask: () => state.go.openTaskOfAsk(item.ref!) }
        : {})}
      now={state.now}
    />
  );
}
