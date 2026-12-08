/**
 * The dispatcher's connections to the world: the task database's API, the
 * Commander bridge that wakes an agent, and the GitHub command line that
 * merges. Each takes its address and a token function, so a token is read
 * when it is needed and never logged or put in an error. The Commander and
 * GitHub connections live in their own files and are exported from here.
 */
import type { TaskApi } from "./dispatcher";
import type { TaskDraft } from "./dispatcher-rules";
import { callTool, type HttpConnection } from "./tasks-tool-call";

export {
  commanderRequest,
  commanderWaker,
  withoutTrailingSlashes,
} from "./commander-waker";
export { githubCommandLineMerger, type CommandRunner } from "./github-merger";
export { callTool, type HttpConnection } from "./tasks-tool-call";

/** The task states that count as open: not `done` and not `dropped`. */
const openStates = new Set(["todo", "doing", "review", "approved", "merged"]);

/** The tool input `task_add` takes for a draft. */
export function taskAddInput(
  draft: TaskDraft,
  by: string,
  today: string,
): Record<string, unknown> {
  return {
    by,
    clientId: draft.clientId,
    title: draft.title,
    summary: draft.summary,
    tags: draft.tags,
    priority: draft.priority,
    kind: "work",
    scheduledFor: today,
    ...(draft.pullRequests ? { pullRequests: draft.pullRequests } : {}),
    ...(draft.tracker ? { tracker: draft.tracker } : {}),
    // Waiting on "You" puts the task on the reader's Waiting on you list,
    // while an agent is still asked to start on it.
    ...(draft.needsYou
      ? {
          blocked: true,
          blockedOn: {
            since: today,
            waitingFor: "You",
            reason:
              "A high or critical security alert: check the fix an agent prepares",
          },
        }
      : {}),
  };
}

/** The task database through the tasks MCP server's HTTP endpoint. */
export function tasksApi(connection: HttpConnection): TaskApi {
  return {
    async add(draft, by, today) {
      const answer = (await callTool(
        connection,
        "task_add",
        taskAddInput(draft, by, today),
      )) as { id?: unknown };
      if (typeof answer?.id !== "string" || !answer.id)
        throw new Error("task_add gave no id");
      return { id: answer.id };
    },
    async isOpen(taskId) {
      const answer = (await callTool(connection, "task_get", {
        id: taskId,
      })) as { state?: unknown };
      return typeof answer?.state === "string" && openStates.has(answer.state);
    },
  };
}
