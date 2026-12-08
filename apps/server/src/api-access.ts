/**
 * Who may call the API. Every route but health names its caller first: a
 * machine by its token, or a person by Tailscale Serve. MCP takes any
 * machine and filters by its scope; the REST routes return every client's
 * records, so they take only callers that see every client.
 */
import type { ApiContext } from "./api-context";
import { problem } from "./api-reply";
import { CallerRefused, identify, type Caller } from "./identity";
import { everyClient } from "./machines";
import { handleMcp } from "./mcp";

/** Whether a caller may use the whole API: a person, or a machine that sees every client. */
export function seesEverything(caller: Caller): boolean {
  return (
    caller.kind === "person" ||
    (caller.kind === "machine" && caller.machine.clients.includes(everyClient))
  );
}

/** Answers an MCP request for a named caller. */
function mcp(
  context: ApiContext,
  request: Request,
  caller: Caller,
): Promise<Response> {
  const { overlay } = context;
  return handleMcp(request, {
    database: context.database,
    version: context.version,
    record: context.record,
    ...(overlay
      ? {
          overlay,
          unknownClaims: () => context.merged()?.unknownClaims ?? [],
        }
      : {}),
    ...(caller.kind === "machine" ? { machine: caller.machine } : {}),
    questions: context.questions,
    activity: context.activity,
    onActivityChange: context.refresh,
  });
}

/**
 * The caller a REST route may serve, or the response: a refusal, or the
 * MCP answer for a request to `/mcp`.
 */
export async function admit(
  context: ApiContext,
  request: Request,
  isMcp: boolean,
  socketAddress?: string,
): Promise<{ caller: Caller } | { response: Response }> {
  let caller: Caller;
  try {
    caller = await identify(
      request,
      socketAddress,
      context.database,
      context.lookupNode,
    );
  } catch (error) {
    if (error instanceof CallerRefused)
      return { response: problem(401, error.message) };
    throw error;
  }
  if (isMcp) {
    if (context.requireTokens && caller.kind !== "machine")
      return { response: problem(401, "MCP needs a machine token") };
    return { response: await mcp(context, request, caller) };
  }
  // The API returns every client's records, so a machine limited to some
  // clients uses MCP, which filters by its scope.
  if (
    (context.requireTokens || caller.kind === "machine") &&
    !seesEverything(caller)
  )
    return {
      response: problem(
        caller.kind === "anonymous" ? 401 : 403,
        caller.kind === "anonymous"
          ? "sign in through Tailscale Serve or send a machine token"
          : "this machine may not see every client; use MCP",
      ),
    };
  return { caller };
}
