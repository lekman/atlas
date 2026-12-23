// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { Runtime } from "@atlas/runtime";
import { isWorklistDoc } from "@atlas/ui/sidebar";
import { useEffect, useState } from "react";

import type { Commander } from "../useCommander";
import type { Worklist } from "../useWorklist";
import { ConsoleStorage } from "./console-storage";
import { FailureWords } from "./failure-words";
import { Triage } from "./triage";

/** One task's grade, as the triage pane saves it. */
export interface Grade {
  ref: string;
  value: string;
  effort: string;
}

/**
 * Triage: Commander suggests a value and an effort for each ungraded
 * database task; the pane opens when the suggestions arrive, and saving
 * them closes it until something needs a triage again. A request that
 * fails, or waits for Commander longer than the time out, ends with a note
 * and the button asks again. The request saved
 * is kept on this device, so its pane stays closed after a reload.
 */
export function useConsoleTriage(
  runtime: Runtime,
  worklist: Worklist,
  commander: Commander,
  now: Date = new Date(),
) {
  const ungraded = Triage.ungraded(worklist.doc?.items ?? []);
  const [cancelled, setCancelled] = useState(() =>
    ConsoleStorage.readText(ConsoleStorage.TRIAGE_CANCELLED),
  );
  const latest = commander.latest("triage");
  const request = latest && latest.id === cancelled ? null : latest;
  const [saved, setSaved] = useState(() =>
    ConsoleStorage.readText(ConsoleStorage.TRIAGE_SAVED),
  );
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const rows = Triage.rows(request, saved, ungraded);
  const state = Triage.state(request, rows, ungraded, now);
  // Open the pane once, when this page sees the suggestions arrive.
  const [seenPending, setSeenPending] = useState<string | null>(null);
  useEffect(() => {
    if (state === "pending" && request) setSeenPending(request.id);
    if (state === "ready" && request && seenPending === request.id) {
      setSeenPending(null);
      setFailed(null);
      setOpen(true);
    }
  }, [state, request, seenPending]);
  const save = (grades: Grade[]) => {
    if (!request) return;
    setSaving(true);
    setFailed(null);
    runtime
      .call("host:dashboard", "task_grade_many", { grades }, { cache: false })
      .then((answer) => {
        const tasks = (answer as { tasks?: unknown } | null)?.tasks;
        if (isWorklistDoc(tasks)) worklist.apply(tasks);
        ConsoleStorage.keepText(ConsoleStorage.TRIAGE_SAVED, request.id);
        setSaved(request.id);
        setOpen(false);
      })
      .catch((err: { message?: string }) =>
        setFailed(
          `Not saved: ${FailureWords.refused(err)}. Your choices are kept.`,
        ),
      )
      .finally(() => setSaving(false));
  };
  return {
    request,
    rows,
    state,
    /** Why the last triage did not arrive, or null. */
    error: Triage.failure(request, state),
    /** Whether the pane shows, which needs suggestions to show. */
    showing: open && rows.length > 0,
    setOpen,
    saving,
    failed,
    save,
    /** Stops waiting for the last request, on this device; the button offers a new one. */
    cancel: () => {
      if (!latest) return;
      ConsoleStorage.keepText(ConsoleStorage.TRIAGE_CANCELLED, latest.id);
      setCancelled(latest.id);
    },
    /** The Triage button: opens the suggestions, or asks Commander for them. True when the pane opened. */
    press: (): boolean => {
      if (state === "ready") {
        setFailed(null);
        setOpen(true);
        return true;
      }
      if (state === "send" || state === "failed")
        void commander.triage(ungraded.length);
      return false;
    },
  };
}
