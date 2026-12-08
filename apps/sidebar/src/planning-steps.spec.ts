import { describe, expect, it } from "bun:test";
import type { WorkItem } from "@atlas/ui/sidebar";

import { stubCommander } from "./console/tests/stubs";
import { PlanningSteps } from "./planning-steps";

describe("PlanningSteps", () => {
  it("says why a change failed, by the runtime's error", () => {
    expect(
      PlanningSteps.failure({ code: "cancelled" }, "Grading", "Nothing saved"),
    ).toBe("Declined in the Claude app. Nothing saved.");
    expect(
      PlanningSteps.failure(
        { code: "not_granted" },
        "Grading",
        "Nothing saved",
      ),
    ).toBe("Grading isn't switched on for this page yet.");
    expect(
      PlanningSteps.failure(
        { message: "runs only right after you act" },
        "Grading",
        "Nothing saved",
      ),
    ).toContain("Nothing saved: try again.");
    expect(PlanningSteps.failure(null, "Grading", "Nothing saved")).toContain(
      "(unknown error)",
    );
  });

  it("says whether an assessment moved the task to another quadrant", () => {
    expect(PlanningSteps.assessed("Do", "Do")).toBe("Saved. Still Do.");
    expect(PlanningSteps.assessed("Do", "Plan")).toBe("Saved. Do → Plan.");
  });

  it("names the session that claimed a task it could not assess", () => {
    expect(
      PlanningSteps.assessFailure({ message: "task claimed by depot-agent" }),
    ).toContain("The depot-agent session has claimed this task");
    expect(PlanningSteps.assessFailure({ code: "cancelled" })).toBe(
      "Declined in the Claude app. Nothing changed.",
    );
  });

  it("queues each move for the Mac mini, by the task's title", async () => {
    const queued: string[] = [];
    const commander = stubCommander(
      {},
      {
        queue: async (record) => {
          queued.push(`${record.ref} ${record.title}`);
          return true;
        },
      },
    );
    const items: WorkItem[] = [
      { ref: "tasks/1", title: "Depot alerts", customer: "halcyon" },
    ];
    expect(
      await PlanningSteps.queueMoves(
        commander,
        items,
        ["tasks/1", "tasks/2"],
        "tomorrow",
      ),
    ).toBe(
      "Queued 2 moves to tomorrow; the Mac mini applies them within a minute.",
    );
    expect(queued).toEqual(["tasks/1 Depot alerts", "tasks/2 tasks/2"]);
  });
});
