import { type ToolAnswer, ToolAnswers } from "@atlas/dashboard-host";
import { z } from "zod/v4";

import type { ServedTools } from "./types";

/** The tools that run on this machine, because the Atlas server does not answer them. The finance pack never leaves the machine that holds it. */
const HERE = new Set(["admin_pack", "atlas_events"]);
/** Longer than the server's own limits, so its answer or its refusal arrives first. */
const TIMEOUT_MILLISECONDS = 180_000;

const Answer = z.object({
  content: z.array(z.object({ type: z.literal("text"), text: z.string() })),
  structuredContent: z.unknown().optional(),
  isError: z.boolean().default(false),
});
const Refusal = z.object({ error: z.string() });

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
    const known = new Set(here.list.map(({ name }) => name));
    return {
      list: here.list,
      call: (name, args) =>
        HERE.has(name) || !known.has(name)
          ? here.call(name, args)
          : AtlasServerTools.#ask(
              `${origin}/api/host/dashboard/${name}`,
              args,
              send,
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
      return ToolAnswers.failed(
        "The Atlas server does not answer. Check that Tailscale is on.",
      );
    }
    const answer = Answer.safeParse(body);
    if (answer.success) return answer.data;
    const refusal = Refusal.safeParse(body);
    return ToolAnswers.failed(
      refusal.success
        ? refusal.data.error
        : "The Atlas server sent an answer this host cannot read",
    );
  }
}
