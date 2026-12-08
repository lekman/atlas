/**
 * `GET /api/agents`: every agent but launched vessels, with its client,
 * the tasks it works on, its open questions, and its live session.
 */
import type { Dataset } from "@atlas/core";

import type { AgentActivity } from "./agent-activity";
import type { QuestionService } from "./agent-questions";
import { everything } from "./api-questions";
import type { SessionReader } from "./session-source";

/** The session addresses an agent's questions can carry. */
export function addressesOf(agent: { id: string; name: string }): Set<string> {
  return new Set(
    [agent.id, agent.name, agent.id.replace(/^session-/, "")].map((n) =>
      n
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-"),
    ),
  );
}

/** How many open questions each agent has, by agent id. */
export function openQuestionCounts(
  questions: QuestionService,
  agents: ReadonlyArray<{ id: string; name: string }>,
): Map<string, number> {
  const counts = new Map<string, number>();
  const open = questions.list({ states: ["open"] }, everything);
  for (const agent of agents) {
    const names = addressesOf(agent);
    const count = open.filter((q) => names.has(q.session.address)).length;
    if (count) counts.set(agent.id, count);
  }
  return counts;
}

/** What the agents list reads besides the dataset. */
export interface AgentListSources {
  questions: QuestionService;
  activity: AgentActivity;
  sessions?: SessionReader;
}

/** The agents list from a served dataset. */
export function agentList(
  dataset: Dataset,
  { questions, activity, sessions }: AgentListSources,
) {
  const clientOf = new Map(dataset.groups.map((g) => [g.id, g.clientId]));
  const live = sessions?.agentSessions();
  const asking = openQuestionCounts(questions, dataset.agents);
  return {
    agents: dataset.agents
      .filter((agent) => !agent.parentId)
      .map((agent) => ({
        id: agent.id,
        name: agent.name,
        clientId: clientOf.get(agent.groupId) ?? null,
        host: agent.host,
        reach: agent.reach,
        status: agent.status,
        note: agent.note,
        workingOn: agent.workingOn,
        ...(agent.activity ? { activity: agent.activity } : {}),
        ...(agent.contextTokens !== undefined
          ? { contextTokens: agent.contextTokens }
          : {}),
        ...(agent.activityAt ? { activityAt: agent.activityAt } : {}),
        activityCounts: activity.counts(agent.id),
        openQuestions: asking.get(agent.id) ?? 0,
        ...(live?.get(agent.id) ? { session: live.get(agent.id) } : {}),
      })),
  };
}
