import { type Agent, sessionAddress } from "@atlas/core";

import { matchSession, type SessionMatch } from "../session-source";

/**
 * The agent behind an author in the task database's log and history.
 *
 * The task tools store an author in one form: lower case, with anything
 * other than letters and digits turned into hyphens, so the session "Star
 * Map 2" writes `star-map-2`. The session reader matches a session name to
 * an agent with `matchSession`: its id or name exactly, or its id or name
 * followed by "-", the longest such match winning. This class asks the
 * same question, with each agent's name also offered in the stored form,
 * so a session the reader matched or docked as an agent is found again
 * from what it wrote.
 */
export class TaskActors {
  /** The agent an author names, or none when no agent or more than one matches equally well. */
  static agentOf(agents: readonly Agent[], by: string): SessionMatch {
    const stored = agents.flatMap((agent) => {
      const name = sessionAddress(agent.name);
      return name && name !== agent.name ? [{ ...agent, name }] : [];
    });
    return matchSession([...agents, ...stored], by);
  }
}
