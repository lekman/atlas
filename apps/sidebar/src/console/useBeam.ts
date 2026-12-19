// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { Runtime } from "@atlas/runtime";
import { type AgentRecord, beamKey, type HerdrDoc } from "@atlas/ui/console";
import { askKey, DISMISS_CHOICE, type WaitingItem } from "@atlas/ui/sidebar";
import { useEffect, useMemo, useState } from "react";

import { askClient, type SidebarConfig } from "../config";
import type { Commander } from "../useCommander";
import { useWaiting } from "../useWaiting";
import { AskDone } from "./ask-done";
import { BeamRows } from "./beam-rows";
import { DraftSweep } from "./draft-sweep";
import { useBeamAnswer } from "./useBeamAnswer";

const NONE: ReadonlySet<string> = new Set();

/** What Beam reads from the console's shared state. */
export interface BeamCore {
  runtime: Runtime;
  config: SidebarConfig;
  commander: Commander;
  /** The asks marked done here, by task ref; absent when nothing marks them. */
  askDone?: { finished: ReadonlySet<string> };
}

/**
 * Beam's state: every ask that waits on the operator, the Herdr terminals
 * that wait on the reader among them, the ask open, the list's search and
 * filter, and answering. An ask whose task was marked done here leaves
 * the list at once.
 */
export function useBeam(
  { runtime, config, commander, askDone }: BeamCore,
  agents: readonly AgentRecord[] | null,
  herdrChanged: () => void,
  herdrLive: HerdrDoc | null = null,
) {
  const waiting = useWaiting(runtime);
  const herdrAsks = useMemo(() => BeamRows.herdr(agents), [agents]);
  // An answer from any view shows in a live read: a draft goes once its terminal no longer waits.
  useEffect(() => DraftSweep.run(herdrLive), [herdrLive]);
  const rows = AskDone.open(
    BeamRows.all(
      BeamRows.waiting(waiting, (item) => askClient(item, config)),
      herdrAsks,
    ),
    askDone?.finished ?? NONE,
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
    /** True once every ask is in, so an ask missing from `rows` is gone (see `BeamRows.complete`). */
    complete: BeamRows.complete(waiting.data, agents),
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
