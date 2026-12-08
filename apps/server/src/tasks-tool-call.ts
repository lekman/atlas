/**
 * One call to a tool on the tasks MCP server over HTTP. The token is read
 * when the call is made and never logged or put in an error.
 */

/** Seconds to wait for an answer before a call counts as failed. */
const timeoutSeconds = 20;

type FetchFunction = (input: string, init: RequestInit) => Promise<Response>;

/** An HTTP address, the token function for it and an optional `fetch`. */
export interface HttpConnection {
  url: string;
  token: () => Promise<string>;
  /** `fetch` unless set; tests pass their own. */
  fetch?: FetchFunction;
}

/**
 * Calls one tool on the tasks MCP server over HTTP, as the `tasks` command
 * and gh-events do: one JSON-RPC `tools/call`, answered as JSON or as one
 * server-sent event. Returns the tool's JSON answer.
 */
export async function callTool(
  connection: HttpConnection,
  tool: string,
  input: Record<string, unknown>,
): Promise<unknown> {
  const send = connection.fetch ?? fetch;
  const response = await send(connection.url, {
    method: "POST",
    headers: {
      accept: "application/json, text/event-stream",
      authorization: `Bearer ${await connection.token()}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: tool, arguments: input },
    }),
    signal: AbortSignal.timeout(timeoutSeconds * 1000),
  });
  if (!response.ok)
    throw new Error(`the tasks API answered HTTP ${response.status}`);
  const raw = await response.text();
  const data = raw
    .split("\n")
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trim())
    .at(-1);
  let message: {
    error?: unknown;
    result?: { content?: { text?: string }[]; isError?: boolean };
  };
  try {
    message = JSON.parse(data ?? raw);
  } catch {
    // biome-ignore lint/style/useErrorCause: moved as it was; the next commit keeps the cause
    throw new Error(`the tasks API's answer to ${tool} was not JSON`);
  }
  if (message.error) throw new Error(`the tasks API refused ${tool}`);
  const text = message.result?.content?.[0]?.text ?? "";
  // A refusal's text is the tasks server's own message, safe to keep.
  if (message.result?.isError)
    throw new Error(`${tool}: ${text.slice(0, 120)}`);
  try {
    return JSON.parse(text) as unknown;
  } catch {
    // biome-ignore lint/style/useErrorCause: moved as it was; the next commit keeps the cause
    throw new Error(`the tasks API's answer to ${tool} was not JSON`);
  }
}
