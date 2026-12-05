import { describe, expect, it } from "bun:test";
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

/** Targets that record each change, in order. */
const recorder = () => {
  const did: string[] = [];
  const say = (what: string) => (value?: unknown) =>
    void did.push(value === undefined ? what : `${what} ${String(value)}`);
  const to: NavigationTargets = {
    setSection: say("section"),
    setRange: say("range"),
    setTask: say("task"),
    setAgent: say("agent"),
    openAgent: say("open agent"),
    setAsk: say("ask"),
    openAsk: say("open ask"),
    closeShield: say("close shield"),
    closeSettings: say("close settings"),
    closeTriage: say("close triage"),
    taskFor: (ref) => tasks.find((t) => t.ref === ref) ?? null,
  };
  return { did, go: ConsoleNavigation.of(to) };
};

describe("ConsoleNavigation", () => {
  it("opens an agent's task on its range in Missions, in front of triage, and closes the agent", () => {
    const { did, go } = recorder();
    go.openTask("db:1");
    expect(did).toEqual([
      "close triage",
      "range tomorrow",
      "section missions",
      "task db:1",
      "agent null",
    ]);
    go.openTask("db:404");
    expect(did).toHaveLength(5);
  });

  it("opens a ticket's task, and nothing for a ticket without one", () => {
    const { did, go } = recorder();
    go.openTicketTask(null);
    go.openTicketTask(tasks[0]);
    expect(did).toEqual([
      "close triage",
      "range tomorrow",
      "section missions",
      "task db:1",
    ]);
  });

  it("opens an agent from the Map fresh, and from a task keeping its last result", () => {
    const { did, go } = recorder();
    go.openAgentFromMap("ops-desk");
    go.openAgentOfTask("field");
    expect(did).toEqual([
      "section agents",
      "open agent ops-desk",
      "section agents",
      "task null",
      "agent field",
    ]);
  });

  it("opens the agent that asked from Beam fresh, closing the ask", () => {
    const { did, go } = recorder();
    go.openAgentOfAsk("field");
    expect(did).toEqual(["section agents", "ask null", "open agent field"]);
  });

  it("opens an agent's question in Beam, and an ask's task in Missions", () => {
    const { did, go } = recorder();
    go.openQuestion("q-open");
    go.openTaskOfAsk("db:1");
    expect(did).toEqual([
      "section beam",
      "open ask ask:atlas:q-open",
      "close triage",
      "section missions",
      "task db:1",
      "ask null",
    ]);
  });

  it("closes everything open on a section change, and the detail on Back", () => {
    const { did, go } = recorder();
    go.selectSection("radar");
    expect(did).toEqual([
      "section radar",
      "task null",
      "close shield",
      "ask null",
      "agent null",
      "close settings",
    ]);
    did.length = 0;
    go.back();
    expect(did).toEqual([
      "close triage",
      "task null",
      "close shield",
      "ask null",
      "agent null",
    ]);
  });
});
