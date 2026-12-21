/**
 * Calls an Atlas MCP tool over HTTP. The machine token is read from the
 * Keychain item atlas-token on each call and never printed.
 */
const URL_ = process.env.ATLAS_MCP_URL ?? "https://server.tail051b7.ts.net/mcp";

function token(): string {
  const r = Bun.spawnSync([
    "/usr/bin/security",
    "find-generic-password",
    "-s",
    "atlas-token",
    "-w",
  ]);
  const t = new TextDecoder().decode(r.stdout).trim();
  if (r.exitCode !== 0 || !t) throw new Error("no atlas-token in the Keychain");
  return t;
}

/** Calls one Atlas tool and returns its answer, parsed when it is JSON. */
export async function call(
  tool: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  const res = await fetch(URL_, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: tool, arguments: args },
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Atlas answered HTTP ${res.status}`);
  return answerOf(await res.text(), tool);
}

/** The tool's answer in an MCP reply, plain or as server-sent events. Throws on an error or a refusal. */
export function answerOf(raw: string, tool: string): unknown {
  const data =
    raw
      .split("\n")
      .filter((l) => l.startsWith("data:"))
      .pop()
      ?.slice(5) ?? raw;
  const msg = JSON.parse(data) as {
    error?: { message?: string };
    result?: { content?: Array<{ text?: string }>; isError?: boolean };
  };
  if (msg.error)
    throw new Error(
      String(msg.error.message ?? "Atlas returned an error").slice(0, 200),
    );
  const text = msg.result?.content?.[0]?.text ?? "";
  if (msg.result?.isError)
    throw new Error(text.slice(0, 200) || `${tool} was refused`);
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
