/**
 * One Atlas MCP tool call over HTTP, and the token it sends. A failed call
 * throws an AtlasFailure with a fixed reason, so a log line built from it
 * never holds text a server wrote.
 */

/** Why a call failed, as a fixed word: the log never holds what a server or a session wrote. */
export type Failure = "http" | "refused" | "unreachable" | "unreadable";

/**
 * A failed Atlas call, with a fixed reason and, for HTTP, the status code.
 * The error underneath, when there is one, is kept as `cause` for a
 * debugger; the log reads only the reason and the status.
 */
export class AtlasFailure extends Error {
  /** The HTTP status code, or null for a failure that is not HTTP. */
  readonly status: number | null;

  constructor(
    readonly reason: Failure,
    options: { status?: number; cause?: unknown } = {},
  ) {
    super(reason, { cause: options.cause });
    this.status = options.status ?? null;
  }
}

/** The fixed reason for a log line: the failure and its status, or "unexpected". */
export const reasonOf = (error: unknown): string =>
  error instanceof AtlasFailure
    ? `${error.reason}${error.status === null ? "" : ` ${error.status}`}`
    : "unexpected";

/** An Atlas on this machine, as `task server` runs it, which asks for no token. */
const LOCAL = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//;

/** The bearer token, "" for a local Atlas, or null when there is none. */
export function bearerToken(url: string): string | null {
  if (LOCAL.test(url)) return "";
  if (process.platform !== "darwin") return null;
  const result = Bun.spawnSync([
    "/usr/bin/security",
    "find-generic-password",
    "-s",
    "atlas-token",
    "-w",
  ]);
  const value = new TextDecoder().decode(result.stdout).trim();
  return result.exitCode === 0 && value ? value : null;
}

/** Calls one Atlas MCP tool and returns its reply, parsed as JSON when it is JSON. */
export async function callTool(
  url: string,
  bearer: string,
  tool: string,
  args: Record<string, string>,
): Promise<unknown> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: tool, arguments: args },
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch((error: unknown) => {
    throw new AtlasFailure("unreachable", { cause: error });
  });
  if (!response.ok) throw new AtlasFailure("http", { status: response.status });
  const raw = await response.text();
  const data =
    raw
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .pop()
      ?.slice(5) ?? raw;
  let message: {
    error?: unknown;
    result?: { content?: Array<{ text?: string }>; isError?: boolean };
  };
  try {
    message = JSON.parse(data);
  } catch (error) {
    throw new AtlasFailure("unreadable", { cause: error });
  }
  if (message.error || message.result?.isError)
    throw new AtlasFailure("refused");
  const reply = message.result?.content?.[0]?.text ?? "";
  try {
    return JSON.parse(reply);
  } catch {
    return reply;
  }
}
