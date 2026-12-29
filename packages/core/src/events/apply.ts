// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
/** How an event changes the dataset. */

import { idTaken } from "../id-taken";
import { type Agent, type Dataset, isVessel } from "../model";
import type { AtlasEvent, LaunchEvent } from "./atlas-event";

/** Why an event was refused: it names something missing, or clashes. */
export interface Refusal {
  reason: "missing" | "conflict";
  message: string;
}

/** Applies events to a dataset, and plans the vessel a launch adds. */
export class EventApplication {
  /**
   * The vessel a launch adds, or why it cannot. The parent must exist and
   * must not itself be a vessel; the new id must be free across every
   * record; every item the vessel works must exist.
   *
   * The vessel joins its parent's group, under its parent's account and on
   * its parent's host, running, and out of reach: a person opens the
   * parent's session, never a subagent's.
   */
  static planLaunch(
    dataset: Dataset,
    event: LaunchEvent,
  ): { vessel: Agent } | { refusal: Refusal } {
    const parent = dataset.agents.find((agent) => agent.id === event.parentId);
    if (!parent)
      return {
        refusal: { reason: "missing", message: `no agent ${event.parentId}` },
      };
    if (isVessel(parent))
      return {
        refusal: {
          reason: "conflict",
          message: `${event.parentId} is a launched vessel and cannot launch another`,
        },
      };
    if (idTaken(dataset, event.agentId))
      return {
        refusal: {
          reason: "conflict",
          message: `${event.agentId} already exists`,
        },
      };
    for (const itemId of event.workingOn ?? [])
      if (!dataset.items.some((item) => item.id === itemId))
        return { refusal: { reason: "missing", message: `no item ${itemId}` } };
    return {
      vessel: {
        id: event.agentId,
        classification: parent.classification,
        boundary: parent.boundary,
        groupId: parent.groupId,
        name: event.name,
        accountId: parent.accountId,
        host: parent.host,
        reach: "none",
        status: "running",
        workingOn: event.workingOn ?? [],
        note: event.text,
        parentId: parent.id,
      },
    };
  }

  /**
   * The dataset after an event, as a new value. Messages, external events,
   * signals, dispatcher and account-switch decisions change nothing stored;
   * they are recorded in the log and drawn. A launch adds a vessel and a
   * return removes it. An event that names something missing is returned
   * unchanged rather than thrown, so a late event about a deleted record
   * cannot stop the stream.
   */
  static apply(dataset: Dataset, event: AtlasEvent): Dataset {
    switch (event.type) {
      case "status-change":
        return {
          ...dataset,
          agents: dataset.agents.map((agent) =>
            agent.id === event.agentId
              ? { ...agent, status: event.to, note: event.text }
              : agent,
          ),
        };
      case "question-answered": {
        const question = dataset.questions.find(
          (record) => record.id === event.questionId,
        );
        if (!question || question.state === "answered") return dataset;
        if (idTaken(dataset, event.decision.id)) return dataset;
        return {
          ...dataset,
          questions: dataset.questions.map((record) =>
            record.id === event.questionId
              ? { ...record, state: "answered", answer: event.answer }
              : record,
          ),
          decisions: [
            ...dataset.decisions,
            { ...event.decision, fromQuestion: question.id },
          ],
        };
      }
      case "agent-launched": {
        const launch = EventApplication.planLaunch(dataset, event);
        if ("refusal" in launch) return dataset;
        return { ...dataset, agents: [...dataset.agents, launch.vessel] };
      }
      case "agent-returned": {
        const vessel = dataset.agents.find(
          (agent) => agent.id === event.agentId,
        );
        if (!vessel || !isVessel(vessel)) return dataset;
        return {
          ...dataset,
          agents: dataset.agents.filter((agent) => agent !== vessel),
        };
      }
      case "agent-message":
      case "external":
      case "signal":
      case "dispatch":
      case "account-switch":
      case "agent-question":
        return dataset;
    }
  }
}

/** `EventApplication.planLaunch`, under the name callers already use. */
export const planLaunch = EventApplication.planLaunch;

/** `EventApplication.apply`, under the name callers already use. */
export const applyEvent = EventApplication.apply;
