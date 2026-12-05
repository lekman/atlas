/**
 * The methods `/mcp` serves. The server keeps no session and no stream
 * between requests, so only POST is served. A GET (a client asking for a
 * stream of server messages) and a DELETE (ending a session) get 405, as
 * the MCP Streamable HTTP transport asks of such a server, and a client
 * that gets 405 for its GET does not ask again.
 *
 * Without this answer the MCP SDK opens the stream with 200 and closes it
 * when the request ends, and an SDK client, Claude Code's among them,
 * opens it again a second later for as long as it stays connected
 * (`tests/mcp-get.test.ts`).
 */
export function refuseMcpMethod(request: Request): Response | undefined {
  if (request.method === "POST") return undefined;
  if (new URL(request.url).pathname !== "/mcp") return undefined;
  return new Response(
    JSON.stringify({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed." },
      id: null,
    }),
    {
      status: 405,
      headers: { Allow: "POST", "Content-Type": "application/json" },
    },
  );
}
