/**
 * What the Herdr reader changes at one poll. It acts only when what it
 * found for an agent changed since its last poll, so a status another
 * source sets in between stays. It sets `waiting` with its own fixed
 * note, and clears only a `waiting` that still carries one of its notes.
 */
import type { Agent, AtlasEvent } from "@atlas/core";

import { HerdrHolds, type HerdrFinding } from "./herdr-holds";

/** What the reader last found for one agent: its note, or none, and the machines that held. */
export interface HerdrMemory {
  note: string | null;
  machines: string[];
}

/** One status change, with the memory the agent keeps once it is recorded. */
export interface HerdrChange {
  event: AtlasEvent | null;
  agentId: string;
  memory: HerdrMemory;
}

/** Decides the status changes for one poll. */
export class HerdrWaitingPlan {
  /**
   * The change for each agent whose finding changed since the last poll.
   * An agent the reader has no memory of counts as changed. A hold stays
   * while any machine that held it does not answer, and after a restart
   * the reader's own waiting is cleared only once every machine answered.
   */
  static changes(
    agents: readonly Agent[],
    finding: HerdrFinding,
    memory: ReadonlyMap<string, HerdrMemory>,
  ): HerdrChange[] {
    const changes: HerdrChange[] = [];
    for (const agent of agents) {
      const before = memory.get(agent.id);
      const hold = finding.holds.get(agent.id);
      const away = (before?.machines ?? []).some(
        (m) => !finding.reachable.has(m),
      );
      if (!hold && before?.note && away) continue;
      if (!hold && !before && !finding.allAnswered) continue;
      const now: HerdrMemory = hold
        ? { note: hold.note, machines: hold.machines }
        : { note: null, machines: [] };
      if (before && before.note === now.note) {
        if (before.machines.join() !== now.machines.join())
          changes.push({ event: null, agentId: agent.id, memory: now });
        continue;
      }
      const event = HerdrWaitingPlan.event(agent, now.note, finding);
      changes.push({ event, agentId: agent.id, memory: now });
    }
    return changes;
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
