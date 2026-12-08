import type { Dataset } from "@atlas/core";
import type { World } from "@atlas/worlds";

import type { InspectorAction } from "../Inspector";

/** The words the shell shows: record kinds, toasts and the map's label. */
export class ShellLabels {
  /** The toast each inspector action shows, apart from Details, which opens a pane. */
  static readonly toasts: Record<Exclude<InspectorAction, "details">, string> =
    {
      "open-session": "Opening the session",
      "ask-status": "Asked for a status update",
      pause: "Paused",
      answer: "Answer recorded as a decision",
      dispatch: "Dispatched to an agent",
      "open-record": "Opened the record",
    };

  /**
   * The world's term for a kind of record, with the real one beside it.
   * `workstream` is the world's word for a workstream in the record's system.
   */
  static kind(world: World, kind: string, workstream: string): string {
    const terms: Record<string, [string, string]> = {
      agent: [world.vocabulary.agent, "agent"],
      item: [world.vocabulary.item, "backlog item"],
      question: [world.vocabulary.question, "open question"],
      decision: [world.vocabulary.decision, "decision"],
      requirement: [world.vocabulary.requirement, "requirement"],
      workstream: [workstream, "workstream"],
    };
    const [themed, real] = terms[kind] ?? [kind, kind];
    return themed.toLowerCase() === real ? real : `${themed} · ${real}`;
  }

  /** What the map shows a screen reader: the world, its systems and agents. */
  static map(world: World, dataset: Dataset): string {
    return `${world.name} map: ${dataset.clients.length - 1} ${world.vocabulary.clients} around ${world.vocabulary.homeName}, ${dataset.agents.length} ${world.vocabulary.agents}.`;
  }
}
