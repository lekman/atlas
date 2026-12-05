/**
 * One line per request for the server's log, which launchd writes to a file
 * on the Mac mini. Each line starts with the time in ISO 8601 and ends with
 * how long the server took to answer, so a slow spell or an outage can be
 * found by time. For a request that opens a stream, such as `/api/events`,
 * the time is until the headers went out.
 */

/** A request slower than this is always logged, in milliseconds. */
export const SLOW_MILLISECONDS = 1000;

/** The longest User-Agent kept on a line. */
const USER_AGENT_LENGTH = 80;

/**
 * The log line for a request that arrived at `at`, was answered with
 * `status` and finished at `end`, or null for a routine poll: a health
 * check that answered quickly and well. Lines for `/mcp` end with the
 * caller's User-Agent, so the client can be told apart.
 */
export function requestLine(
  request: Request,
  status: number,
  at: Date,
  end: Date,
): string | null {
  const path = new URL(request.url).pathname;
  const milliseconds = end.getTime() - at.getTime();
  if (
    request.method === "GET" &&
    path === "/api/health" &&
    status < 400 &&
    milliseconds < SLOW_MILLISECONDS
  )
    return null;
  const parts = [
    at.toISOString(),
    request.method,
    path,
    String(status),
    `${milliseconds}ms`,
  ];
  const userAgent = request.headers.get("user-agent");
  if (path === "/mcp" && userAgent)
    parts.push(JSON.stringify(userAgent.slice(0, USER_AGENT_LENGTH)));
  return parts.join(" ");
}
