/**
 * The Commander bridge that wakes an agent. The token is read when a
 * request is sent and never logged or put in an error.
 */
import type { AgentWaker, WakeRequest } from "./dispatcher";
import type { HttpConnection } from "./tasks-tool-call";

/**
 * The body of an `execute` request to the Commander bridge, in the shape
 * the dashboard's `commander_send` sends. `ref` names a task database task
 * as `db:<id>`, as the dashboard does.
 */
export function commanderRequest(
  request: WakeRequest,
  requestedAt: string,
): Record<string, unknown> {
  return {
    id: request.requestId,
    action: "execute",
    client: request.clientName,
    title: request.title,
    key: request.key,
    link: request.url,
    band: "today",
    day: request.day,
    ref: `db:${request.taskId}`,
    requestedAt,
  };
}

/** An address without the slashes it ends with, trimmed in one pass. */
export function withoutTrailingSlashes(url: string): string {
  let end = url.length;
  while (end > 0 && url[end - 1] === "/") end -= 1;
  return url.slice(0, end);
}

/**
 * Wakes an agent through the Commander bridge: `POST /requests` with the
 * bridge's shared token. Commander stores the request and dispatches the
 * task to a worker session. The same request id sent twice is one request.
 */
export function commanderWaker(
  connection: HttpConnection & { now?: () => Date },
): AgentWaker {
  return {
    async wake(request) {
      const send = connection.fetch ?? fetch;
      const requestedAt = (connection.now?.() ?? new Date())
        .toISOString()
        .replace(/\.\d{3}Z$/, "Z");
      const response = await send(
        `${withoutTrailingSlashes(connection.url)}/requests`,
        {
          method: "POST",
          headers: {
            accept: "application/json",
            authorization: `Bearer ${await connection.token()}`,
            "content-type": "application/json",
          },
          body: JSON.stringify(commanderRequest(request, requestedAt)),
          signal: AbortSignal.timeout(10_000),
        },
      );
      if (!response.ok)
        throw new Error(`Commander answered HTTP ${response.status}`);
    },
  };
}
