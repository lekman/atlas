// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  answeredView,
  askKey,
  askReference,
  DISMISS_CHOICE,
  Note,
  WaitingOnYou,
} from "@atlas/ui/sidebar";

import { AskAnswer } from "./ask-answer";
import { Failure } from "./failure";
import type { SidebarState } from "./useSidebar";
import { waitingRows } from "./waiting";

/**
 * The asks waiting on the operator for the client in focus, each with
 * copy, dismiss and open. An answered ask hides for ten minutes, then
 * shows again marked late.
 */
function askRows(s: SidebarState) {
  const { commander, config, workItems } = s;
  const operator = config.operator ?? "you";
  return waitingRows(s.waiting.data?.items ?? [], s.focus, config, s.clientOf)
    .flatMap((row) => {
      // A stale ask leaves the list; the console's search still finds it.
      if (row.item.stale) return [];
      const sent = AskAnswer.latest(commander.records, row.item);
      const view = answeredView(sent, s.now);
      if (view === "hide") return [];
      return [
        view === "late" ? { ...row, answeredAt: sent!.requestedAt } : row,
      ];
    })
    .map((row) => ({
      ...row,
      onCopy: () => s.copyLine(askReference(row.item, operator)),
      onDismiss: askKey(row.item)
        ? () => {
            commander
              .answer(row.item, { choice: DISMISS_CHOICE })
              .catch((error: unknown) =>
                console.warn(
                  "commander: the dismiss was not sent",
                  Failure.code(error),
                ),
              );
          }
        : undefined,
    }))
    .map((row) => {
      // A waiting task opens its details once the worklist has it.
      const task =
        row.item.kind === "task" && row.item.ref
          ? workItems?.find((t) => t.ref === row.item.ref)
          : undefined;
      if (task) return { ...row, onOpen: () => s.openDetails(task) };
      return row.item.kind !== "task" && askKey(row.item)
        ? { ...row, onOpen: () => s.setAsking(row.item) }
        : row;
    });
}

/**
 * What shows above the worklist: the tasks waiting on the operator (an
 * agent's question goes to Commander, and is not listed here), then
 * the notes and errors from copying, planning, task actions, Commander,
 * the worklist and the task database.
 */
export function WorklistNotes({ s }: { s: SidebarState }) {
  const { planning, actions, commander, worklist } = s;
  return (
    <>
      <WaitingOnYou
        operator={s.config.operator ?? "you"}
        errors={s.waiting.data?.errors}
        rows={askRows(s).filter((row) => row.item.kind === "task")}
      />
      {s.workNote && <Note onClose={s.clearWorkNote}>{s.workNote}</Note>}
      {planning.note && (
        <Note onClose={planning.busy ? undefined : planning.clearNote}>
          {planning.note}
        </Note>
      )}
      {actions.error && (
        <Note tone="err" onClose={actions.clearError}>
          {actions.error}
        </Note>
      )}
      {commander.error && (
        <Note tone="err" onClose={commander.clearError}>
          {commander.error}
        </Note>
      )}
      {worklist.error && <Note tone="err">{worklist.error.text}</Note>}
      {worklist.doc?.database?.ok === false && (
        <Note tone="err">
          The task database didn't answer, so clients that live there are
          missing: {worklist.doc.database.error || "no answer"}.
        </Note>
      )}
    </>
  );
}
