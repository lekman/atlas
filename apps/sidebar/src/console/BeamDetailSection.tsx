// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import {
  BeamDetail,
  beamKey,
  HerdrAskDetail,
  HerdrAskForms,
} from "@atlas/ui/console";
import { askReference, DISMISS_CHOICE } from "@atlas/ui/sidebar";

import { copyText } from "../useTaskActions";
import { AgentLinks } from "./agent-links";
import { AskDone } from "./ask-done";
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
 * The ask open in Beam, with its answer form. A Herdr terminal on a
 * question or a permission prompt shows the answer form the Terminal
 * view and the Map use; any other ask, Beam's own. A Herdr ask cannot be
 * dismissed, only answered in its terminal; a task's ask opens its task.
 * When the agent that asked is known, Open agent shows it in Agents, on
 * its live terminal. A task's ask also has Done, for when the operator
 * already did it: it completes the task today, and the ask leaves Beam.
 */
export function BeamDetailSection({ state, row }: BeamDetailSectionProps) {
  const { beam, askDone } = state;
  const { item, form } = row;
  const key = beamKey(item);
  const asker = AgentLinks.forAsk(state.agents.all, item, row.client);
  const clientName = row.client ? state.systemName(row.client) : "Other";
  const copy = () => void copyText(askReference(item, beam.operator));
  return (
    <>
      {asker ? (
        <p className="console-ask-agent">
          <span>
            Asked by <strong>{asker.name}</strong>
          </span>
          <button
            type="button"
            className="console-secondary"
            aria-label={`Open agent ${asker.name}`}
            onClick={() => state.go.openAgentOfAsk(asker.id)}
          >
            Open agent
          </button>
        </p>
      ) : null}
      {form ? (
        <HerdrAskDetail
          key={key}
          item={item}
          form={form}
          clientName={clientName}
          pending={beam.answering.pending === key}
          failed={beam.answering.failed}
          onSend={(replies) =>
            void beam.answering.answer(
              item,
              HerdrAskForms.answer(form, replies),
            )
          }
          onCopy={copy}
          now={state.now}
        />
      ) : (
        <BeamDetail
          key={key}
          item={item}
          clientName={clientName}
          operator={beam.operator}
          pending={
            beam.answering.pending === key ||
            (askDone.pending !== null && askDone.pending === item.ref)
          }
          failed={beam.answering.failed ?? askDone.error}
          onSend={(answer) => beam.answering.answer(item, answer)}
          {...(AskDone.task(item)
            ? { onDone: () => void askDone.done(item) }
            : {})}
          {...(item.kind === "herdr"
            ? {}
            : {
                onDismiss: () =>
                  beam.answering.answer(item, { choice: DISMISS_CHOICE }),
              })}
          onCopy={copy}
          {...(item.kind === "task" && item.ref
            ? { onOpenTask: () => state.go.openTaskOfAsk(item.ref!) }
            : {})}
          now={state.now}
        />
      )}
    </>
  );
}
