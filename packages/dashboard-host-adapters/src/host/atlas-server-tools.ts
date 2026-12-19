// biome-ignore-all lint/plugin/@lekman/biome-config/no-requests: baseline in architecture.json
import { type ToolAnswer, ToolAnswers } from "@atlas/dashboard-host";
import { z } from "zod/v4";

import type { ServedTools } from "./types";

/** The tools that run on this machine, because the Atlas server does not answer them. The finance pack never leaves the machine that holds it. `atlas_events` reads the server's event log itself. */
const HERE = new Set(["admin_pack", "atlas_events"]);
/** Longer than the server's longest limit (170 seconds for `sync_now`) and the start of its dashboard host, so its answer or its refusal arrives first. */
const TIMEOUT_MILLISECONDS = 240_000;

const Answer = z.object({
  content: z.array(z.object({ type: z.literal("text"), text: z.string() })),
  structuredContent: z.unknown().optional(),
  isError: z.boolean().default(false),
});
const Refusal = z.object({
  error: z.string(),
  code: z.string().optional(),
});
/** What Bun calls a connection that was never made, so the server got nothing. */
const NEVER_SENT = new Set(["ConnectionRefused", "FailedToOpenSocket"]);
const NO_ANSWER =
  "The Atlas server does not answer. Check that Tailscale is on.";

/** Sends one request; the specs give a stand-in. */
export type SendRequest = (url: string, init: RequestInit) => Promise<Response>;

/**
 * The host's tools, answered by the Atlas server, so every machine reads
 * and changes one worklist. When the server does not answer, a call fails
 * and says so. It never runs here instead, because two machines could then
 * each change their own copy.
 */
export class AtlasServerTools {
  /** The tools of `here`, with their calls sent to the server at `address`. */
  static create(
    address: string,
    here: ServedTools,
    send: SendRequest = (url, init) => fetch(url, init),
  ): ServedTools {
    const origin = AtlasServerTools.#origin(address);
    const known = new Map(here.list.map((tool) => [tool.name, tool]));
    return {
      list: here.list,
      call: (name, args) =>
        HERE.has(name) || !known.has(name)
          ? here.call(name, args)
          : AtlasServerTools.#ask(
              `${origin}/api/host/dashboard/${name}`,
              args,
              send,
              known.get(name)?.annotations?.readOnlyHint === true
                ? ToolAnswers.failed
                : (reason) => AtlasServerTools.#unsure(name, args, reason),
            ),
    };
  }

  /** The server's address. Plain http is for this machine only, since a call can hold what a person wrote. */
  static #origin(address: string): string {
    const { protocol, hostname, origin } = new URL(address);
    const local = hostname === "127.0.0.1" || hostname === "localhost";
    if (protocol === "https:" || (protocol === "http:" && local)) return origin;
    throw new Error("ATLAS_SERVER_URL must be an https address");
  }

  static async #ask(
    url: string,
    args: Record<string, unknown>,
    send: SendRequest,
    lost: (reason: string) => ToolAnswer,
  ): Promise<ToolAnswer> {
    let body: unknown;
    try {
      const response = await send(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(args),
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MILLISECONDS),
      });
      body = await response.json();
    } catch (error) {
      console.error("the Atlas server did not answer:", error);
      const code = (error as { code?: unknown }).code;
      return typeof code === "string" && NEVER_SENT.has(code)
        ? ToolAnswers.failed(NO_ANSWER)
        : lost(NO_ANSWER);
    }
    const answer = Answer.safeParse(body);
    if (answer.success) return answer.data;
    const refusal = Refusal.safeParse(body);
    if (!refusal.success)
      return lost("The Atlas server sent an answer this host cannot read");
    const { code, error } = refusal.data;
    // The server's own dashboard host stopped answering, so the call may have run.
    return code === "server_unavailable"
      ? lost(error)
      : ToolAnswers.failed(error);
  }

  /** A change whose answer was lost. It may have been made, so nothing here invites a second try. */
  static #unsure(
    name: string,
    { address }: Record<string, unknown>,
    reason: string,
  ): ToolAnswer {
    if (name === "herdr_send")
      return ToolAnswers.ok({ address, sent: null, unsure: true, reason });
    return ToolAnswers.failed(
      `No answer came back, so this may have been done. Check before you do it again. ${reason}`,
    );
  }
}
