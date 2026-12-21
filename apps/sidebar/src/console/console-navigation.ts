// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { type Range, type Section, taskKey } from "@atlas/ui/console";
import type { WorkItem } from "@atlas/ui/sidebar";

import { TaskMenu } from "./task-menu";

/** The state each move between sections changes, from the sections' own hooks. */
export interface NavigationTargets {
  /** The section open now, whose detail Back closes. */
  section: Section;
  setSection: (section: Section) => void;
  setRange: (range: Range) => void;
  /** Puts Missions on All open, where the range shows every task. */
  showAllOpen: () => void;
  /** Puts Missions on its task list, from any other pane. */
  showTasks: () => void;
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
 * rail's own section change and Back. Each opens the one thing it leads to.
 * The task open in Missions and the agent open in Agents stay open when
 * the reader moves away, so each section shows its own pick on return,
 * and Back closes only the open section's detail. An ask and a shield
 * close when the reader leaves them.
 */
export class ConsoleNavigation {
  /** The moves, bound to the state they change. */
  static of(to: NavigationTargets) {
    /** Missions on All open and the range that shows the task, with the task open in front of triage. */
    const showTask = (task: WorkItem) => {
      to.closeTriage();
      to.showTasks();
      to.showAllOpen();
      to.setRange(TaskMenu.rangeOf(task.band));
      to.setSection("missions");
      to.setTask(taskKey(task));
    };
    return {
      /** From an agent, or the Map, to a task it names; the agent stays open in Agents. */
      openTask: (ref: string) => {
        const task = to.taskFor(ref);
        if (task) showTask(task);
      },
      /** From a ticket on Missions' Tickets pane to the task that tracks it. */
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
      /** From a task to the agent that claimed it; the task stays open in Missions. */
      openAgentOfTask: (id: string) => {
        to.setSection("agents");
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
        to.showTasks();
        to.setTask(ref);
        to.setAsk(null);
      },
      /** The rail's section change: the shield, the ask and settings close; the task and the agent stay. */
      selectSection: (next: Section) => {
        to.setSection(next);
        to.closeShield();
        to.setAsk(null);
        to.closeSettings();
      },
      /** Back: the open section's detail closes, and the triage pane with it. */
      back: () => {
        to.closeTriage();
        if (to.section === "missions") to.setTask(null);
        if (to.section === "shields") to.closeShield();
        if (to.section === "beam") to.setAsk(null);
        if (to.section === "agents") to.setAgent(null);
      },
    };
  }
}
