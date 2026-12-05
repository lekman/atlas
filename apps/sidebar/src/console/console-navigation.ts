import { taskKey, type Range, type Section } from "@atlas/ui/console";
import type { WorkItem } from "@atlas/ui/sidebar";

import { TaskMenu } from "./task-menu";

/** The state each move between sections changes, from the sections' own hooks. */
export interface NavigationTargets {
  setSection: (section: Section) => void;
  setRange: (range: Range) => void;
  /** Opens a task in Missions by its key, or closes it. */
  setTask: (key: string | null) => void;
  /** Opens an agent, or closes it, keeping the result of the last message. */
  setAgent: (id: string | null) => void;
  /** Opens an agent and forgets the result of the last message. */
  openAgent: (id: string) => void;
  /** Opens an ask in Beam by its key, or closes it. */
  setAsk: (key: string | null) => void;
  /** Opens an ask and forgets a failed answer. */
  openAsk: (key: string) => void;
  closeShield: () => void;
  closeSettings: () => void;
  closeTriage: () => void;
  /** The task a ref names, never a meeting. */
  taskFor: (ref: string) => WorkItem | null;
}

/**
 * The moves between sections: from an agent or a ticket to its task, from
 * the Map, an ask or a task to an agent, from an agent to its question, and the
 * rail's own section change and Back. Each opens the one thing it leads to
 * and closes what it leaves.
 */
export class ConsoleNavigation {
  /** The moves, bound to the state they change. */
  static of(to: NavigationTargets) {
    /** Missions on the range that shows the task, with the task open in front of triage. */
    const showTask = (task: WorkItem) => {
      to.closeTriage();
      to.setRange(TaskMenu.rangeOf(task.band));
      to.setSection("missions");
      to.setTask(taskKey(task));
    };
    return {
      /** From an agent, or the Map, to a task it names; the agent closes. */
      openTask: (ref: string) => {
        const task = to.taskFor(ref);
        if (!task) return;
        showTask(task);
        to.setAgent(null);
      },
      /** From a Radar ticket to the task that tracks it. */
      openTicketTask: (task: WorkItem | null | undefined) => {
        if (task) showTask(task);
      },
      /** From the Map to an agent. */
      openAgentFromMap: (id: string) => {
        to.setSection("agents");
        to.openAgent(id);
      },
      /** From an ask in Beam to the agent that asked, on Terminal; the ask closes. */
      openAgentOfAsk: (id: string) => {
        to.setSection("agents");
        to.setAsk(null);
        to.openAgent(id);
      },
      /** From a task to the agent that claimed it; the task closes. */
      openAgentOfTask: (id: string) => {
        to.setSection("agents");
        to.setTask(null);
        to.setAgent(id);
      },
      /** From an agent's message to its question in Beam. */
      openQuestion: (id: string) => {
        to.setSection("beam");
        to.openAsk(`ask:atlas:${id}`);
      },
      /** From an ask to its task; the ask closes. */
      openTaskOfAsk: (ref: string) => {
        to.closeTriage();
        to.setSection("missions");
        to.setTask(ref);
        to.setAsk(null);
      },
      /** The rail's section change: everything open closes, settings too. */
      selectSection: (next: Section) => {
        to.setSection(next);
        to.setTask(null);
        to.closeShield();
        to.setAsk(null);
        to.setAgent(null);
        to.closeSettings();
      },
      /** Back: the detail closes, and the triage pane with it. */
      back: () => {
        to.closeTriage();
        to.setTask(null);
        to.closeShield();
        to.setAsk(null);
        to.setAgent(null);
      },
    };
  }
}
