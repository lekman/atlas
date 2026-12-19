// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import type { Runtime } from "@atlas/runtime";
import {
  isWorklistDoc,
  skippedText,
  type AssessChange,
  type TriageGrade,
  type WorkItem,
  type WorklistDoc,
} from "@atlas/ui/sidebar";
import { useCallback, useEffect, useState } from "react";

import { PlanningSteps } from "./planning-steps";
import { type PlanningCall, useAssess } from "./useAssess";
import type { Commander } from "./useCommander";

/** The sidebar's planning actions: move, grade and assess tasks, with what each said. */
export interface Planning {
  /** Moves several database tasks at once, so the app asks once. */
  moveMany: (refs: string[], to: string) => Promise<void>;
  /** Saves grades from Triage. */
  grade: (grades: TriageGrade[]) => Promise<void>;
  /** Saves one task's value, effort or due date. */
  assess: (item: WorkItem, change: AssessChange) => Promise<void>;
  busy: boolean;
  /** What the last move said; it closes by itself after a minute. */
  note: string | null;
  clearNote: () => void;
  /** What the last grading said, shown in Triage. */
  triageNote: string | null;
  /** What the last assessment said, and for which task. */
  assessNote: { ref: string; text: string } | null;
}

/** Moving, grading and assessing tasks through the local server, or the phone inbox for moves. */
export function usePlanning(
  runtime: Runtime,
  commander: Commander,
  items: readonly WorkItem[] | null,
  onFresh: (doc: WorklistDoc) => void,
): Planning {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [triageNote, setTriageNote] = useState<string | null>(null);

  useEffect(() => {
    if (!note || busy) return;
    const timer = setTimeout(() => setNote(null), 60000);
    return () => clearTimeout(timer);
  }, [note, busy]);

  const call: PlanningCall = useCallback(
    async (tool, args) => {
      const answer = ((await runtime.call("host:dashboard", tool, args, {
        cache: false,
      })) ?? {}) as Awaited<ReturnType<PlanningCall>>;
      if (isWorklistDoc(answer.tasks)) onFresh(answer.tasks);
      return answer;
    },
    [runtime, onFresh],
  );

  const moveMany: Planning["moveMany"] = useCallback(
    async (refs, to) => {
      if (!refs.length || busy) return;
      setBusy(true);
      setNote(`Moving ${refs.length} to ${to}…`);
      try {
        if (!runtime.present) {
          setNote(await PlanningSteps.queueMoves(commander, items, refs, to));
          return;
        }
        const answer = await call("task_move_many", { refs, to });
        setNote(
          `Moved ${(answer.moved ?? []).length} to ${to}${skippedText(answer.skipped ?? [])}.`,
        );
      } catch (err) {
        setNote(
          (err as { code?: string }).code === "server_not_connected"
            ? await PlanningSteps.queueMoves(commander, items, refs, to)
            : PlanningSteps.failure(
                err,
                "Moving several tasks at once",
                "Nothing moved",
              ),
        );
      } finally {
        setBusy(false);
      }
    },
    [busy, runtime, call, commander, items],
  );

  const grade: Planning["grade"] = useCallback(
    async (grades) => {
      if (!grades.length || busy) return;
      if (!runtime.present) {
        setTriageNote(
          "Grading needs the Claude desktop app on your Mac, with the local dashboard server running.",
        );
        return;
      }
      setBusy(true);
      setTriageNote(`Saving ${grades.length}…`);
      try {
        const answer = await call("task_grade_many", { grades });
        setTriageNote(
          `Graded ${(answer.graded ?? []).length}${skippedText(answer.skipped ?? [])}.`,
        );
      } catch (err) {
        setTriageNote(
          PlanningSteps.failure(
            err,
            "Grading",
            "Nothing was saved and your choices are kept",
          ),
        );
      } finally {
        setBusy(false);
      }
    },
    [busy, runtime, call],
  );

  const { assess, assessNote } = useAssess(call);
  return {
    moveMany,
    grade,
    assess,
    busy,
    note,
    clearNote: () => setNote(null),
    triageNote,
    assessNote,
  };
}
