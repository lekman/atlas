/**
 * What the Herdr reader changes at one poll. It acts only when what it
 * found for an agent changed since its last poll, so a status another
 * source sets in between stays. It sets `waiting` with its own fixed
 * note, and clears only a `waiting` that still carries one of its notes.
 */
import type { Agent, AtlasEvent } from "@atlas/core";

import { HerdrHolds, type HerdrFinding } from "./herdr-holds";

/** What the reader last found for one agent: its note, or none, and the machine that held. */
export interface HerdrMemory {
  note: string | null;
  machine: string | null;
}

/** Decides the status changes for one poll. */
export class HerdrWaitingPlan {
  /**
   * The events to record, and the memory for the next poll. An agent the
   * reader has no memory of counts as changed, so after a restart a
   * waiting it set earlier is still cleared when nothing holds. A hold on
   * a machine that did not answer is kept until that machine answers.
   */
  static changes(
    agents: readonly Agent[],
    finding: HerdrFinding,
    memory: ReadonlyMap<string, HerdrMemory>,
  ): { events: AtlasEvent[]; memory: Map<string, HerdrMemory> } {
    const events: AtlasEvent[] = [];
    const next = new Map<string, HerdrMemory>();
    for (const agent of agents) {
      const before = memory.get(agent.id);
      const hold = finding.holds.get(agent.id);
      if (
        !hold &&
        before?.note &&
        before.machine &&
        !finding.reachable.has(before.machine)
      ) {
        next.set(agent.id, before);
        continue;
      }
      const now: HerdrMemory = hold
        ? { note: hold.note, machine: hold.machine }
        : { note: null, machine: null };
      next.set(agent.id, now);
      if (before && before.note === now.note) continue;
      const event = HerdrWaitingPlan.event(agent, now.note, finding);
      if (event) events.push(event);
    }
    return { events, memory: next };
  }

  /** The event that moves one agent to what the reader found, or null when it should stay. */
  private static event(
    agent: Agent,
    note: string | null,
    finding: HerdrFinding,
  ): AtlasEvent | null {
    const ours = agent.status === "waiting" && HerdrHolds.isOurs(agent.note);
    if (note) {
      // A blocked agent, or one waiting for another reason, keeps that.
      if (agent.status === "blocked" || agent.status === "error") return null;
      if (agent.status === "waiting" && !ours) return null;
      if (ours && agent.note === note) return null;
      return {
        type: "status-change",
        agentId: agent.id,
        to: "waiting",
        text: note,
      };
    }
    if (!ours) return null;
    return finding.working.has(agent.id)
      ? {
          type: "status-change",
          agentId: agent.id,
          to: "running",
          text: "Session busy",
        }
      : {
          type: "status-change",
          agentId: agent.id,
          to: "idle",
          text: "Session idle",
        };
  }
}
