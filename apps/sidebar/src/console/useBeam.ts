import type { Runtime } from "@atlas/runtime";
import { beamKey, type AgentRecord } from "@atlas/ui/console";
import { askKey, DISMISS_CHOICE, type WaitingItem } from "@atlas/ui/sidebar";
import { useMemo, useState } from "react";

import { askClient, type SidebarConfig } from "../config";
import type { Commander } from "../useCommander";
import { useWaiting } from "../useWaiting";
import { BeamRows } from "./beam-rows";
import { useBeamAnswer } from "./useBeamAnswer";

/**
 * Beam's state: every ask that waits on the operator, the Herdr terminals
 * that wait on the reader among them, the ask open, the list's search and
 * filter, and answering.
 */
export function useBeam(
  runtime: Runtime,
  config: SidebarConfig,
  commander: Commander,
  agents: readonly AgentRecord[] | null,
  herdrChanged: () => void,
) {
  const waiting = useWaiting(runtime);
  const herdrAsks = useMemo(() => BeamRows.herdr(agents), [agents]);
  const rows = BeamRows.all(
    BeamRows.waiting(waiting, (item) => askClient(item, config)),
    herdrAsks,
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [showAnswered, setShowAnswered] = useState(false);
  const answering = useBeamAnswer(
    runtime,
    commander,
    setSelected,
    herdrChanged,
  );
  /** "Answered" or "Dismissed" once an answer went out, and not for a failed one. */
  const isAnswered = (item: WaitingItem) => {
    const sent = commander.latest(askKey(item) ?? undefined);
    const last = sent?.action === "answer" ? sent : null;
    if (!last || last.state === "failed") return null;
    return last.answer?.choice === DISMISS_CHOICE ? "Dismissed" : "Answered";
  };
  return {
    /** Every ask, null while nothing has answered. */
    rows,
    /** True once both the waiting asks and the agents have answered, so an ask missing from `rows` is gone. */
    complete: waiting.data !== null && agents !== null,
    /** The open ask's row, or null. */
    row: BeamRows.find(rows, selected),
    notes: [
      ...(waiting.error ? [waiting.error.text] : []),
      ...(waiting.data?.errors ?? []).map((e) => `Not read: ${e}`),
    ],
    selected,
    setSelected,
    /** Opens an ask, forgetting a failed answer to the last one. */
    open: (item: WaitingItem) => {
      answering.setFailed(null);
      setSelected(beamKey(item));
    },
    /** Opens an ask by its key, forgetting a failed answer. */
    openKey: (key: string) => {
      answering.setFailed(null);
      setSelected(key);
    },
    query,
    setQuery,
    showAnswered,
    setShowAnswered,
    isAnswered,
    /** How many asks still wait for an answer. */
    unanswered: (rows ?? []).filter((r) => !isAnswered(r.item)).length,
    answering,
    operator: config.operator ?? "you",
  };
}
