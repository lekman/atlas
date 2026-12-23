import { describe, expect, it } from "bun:test";
import type { Section } from "@atlas/ui/console";
import type { WorkItem } from "@atlas/ui/sidebar";

import {
  ConsoleNavigation,
  type NavigationTargets,
} from "./console-navigation";

const tasks: WorkItem[] = [
  {
    ref: "db:1",
    title: "Move the depot alerts",
    customer: "kestrel",
    band: "tomorrow",
  },
];

/** Targets that record each change, in order, with `section` open. */
const recorder = (section: Section = "missions") => {
  const did: string[] = [];
  const say = (what: string) => (value?: unknown) =>
    void did.push(value === undefined ? what : `${what} ${String(value)}`);
  const to: NavigationTargets = {
    section,
    setSection: say("section"),
    setRange: say("range"),
    showAllOpen: say("all open"),
    showTasks: say("tasks"),
    setTask: say("task"),
    setAgent: say("agent"),
    openAgent: say("open agent"),
    closeShield: say("close shield"),
    closeSettings: say("close settings"),
    closeTriage: say("close triage"),
    taskFor: (ref) => tasks.find((t) => t.ref === ref) ?? null,
  };
  return { did, go: ConsoleNavigation.of(to) };
};

describe("ConsoleNavigation", () => {
  it("opens an agent's task on its range in Missions, in front of triage, and keeps the agent open in Agents", () => {
    const { did, go } = recorder("agents");
    go.openTask("db:1");
    expect(did).toEqual([
      "close triage",
      "tasks",
      "all open",
      "range tomorrow",
      "section missions",
      "task db:1",
    ]);
    go.openTask("db:404");
    expect(did).toHaveLength(6);
  });

  it("opens a ticket's task, and nothing for a ticket without one", () => {
    const { did, go } = recorder("map");
    go.openTicketTask(null);
    go.openTicketTask(tasks[0]);
    expect(did).toEqual([
      "close triage",
      "tasks",
      "all open",
      "range tomorrow",
      "section missions",
      "task db:1",
    ]);
  });

  it("opens an agent from the Map fresh, and from a task keeping the task open in Missions", () => {
    const { did, go } = recorder("map");
    go.openAgentFromMap("ops-desk");
    go.openAgentOfTask("field");
    expect(did).toEqual([
      "section agents",
      "open agent ops-desk",
      "section agents",
      "agent field",
    ]);
  });

  it("keeps the task and the agent on a section change, and closes the shield and settings", () => {
    const { did, go } = recorder("missions");
    go.selectSection("agents");
    expect(did).toEqual(["section agents", "close shield", "close settings"]);
  });

  it("closes only the open section's detail on Back, and the triage pane", () => {
    const backIn = (section: Section) => {
      const { did, go } = recorder(section);
      go.back();
      return did;
    };
    expect(backIn("missions")).toEqual(["close triage", "task null"]);
    expect(backIn("agents")).toEqual(["close triage", "agent null"]);
    expect(backIn("shields")).toEqual(["close triage", "close shield"]);
    expect(backIn("log")).toEqual(["close triage"]);
  });
});
