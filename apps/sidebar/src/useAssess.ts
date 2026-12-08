import { isWorklistDoc } from "@atlas/ui/sidebar";
import { useCallback, useState } from "react";

import { PlanningSteps } from "./planning-steps";
import type { Planning } from "./usePlanning";

/** What the local server answers a planning call with. */
export interface PlanningAnswer {
  tasks?: unknown;
  moved?: unknown[];
  graded?: unknown[];
  skipped?: Array<{ why?: string }>;
}

/** A planning call to the local server, which shows any fresh worklist it answers with. */
export type PlanningCall = (
  tool: string,
  args: Record<string, unknown>,
) => Promise<PlanningAnswer>;

/** Saving one task's value, effort or due date, and what it said. */
export function useAssess(
  call: PlanningCall,
): Pick<Planning, "assess" | "assessNote"> {
  const [assessNote, setAssessNote] = useState<Planning["assessNote"]>(null);
  const assess: Planning["assess"] = useCallback(
    async (item, change) => {
      if (!item.ref) return;
      const before = PlanningSteps.quadrant(item);
      setAssessNote({ ref: item.ref, text: "Saving…" });
      try {
        const answer = await call("task_assess", { ref: item.ref, ...change });
        const fresh = isWorklistDoc(answer.tasks)
          ? answer.tasks.items.find((t) => t.ref === item.ref)
          : undefined;
        const after = fresh ? PlanningSteps.quadrant(fresh) : before;
        setAssessNote({
          ref: item.ref,
          text: PlanningSteps.assessed(before, after),
        });
      } catch (err) {
        setAssessNote({
          ref: item.ref,
          text: PlanningSteps.assessFailure(err),
        });
      }
    },
    [call],
  );
  return { assess, assessNote };
}
