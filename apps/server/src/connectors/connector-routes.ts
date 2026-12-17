/**
 * The connectors over HTTP. Nothing here ever answers with a credential.
 *
 * | Route                           | What it does                                        |
 * | ------------------------------- | --------------------------------------------------- |
 * | GET    /api/connectors          | Each connector, its fields and whether it has one   |
 * | PUT    /api/connectors/:id      | Signs in with new values, and saves them if it works |
 * | DELETE /api/connectors/:id      | Deletes the saved values                            |
 * | DELETE /api/connectors/:id?waiting | Gives up a sign-in that waits for the person; a saved one stays |
 * | POST   /api/connectors/:name/:tool | Calls a tool, as the claude.ai connector answers it |
 */
import type { Caller } from "../identity";
import { json, readJson, refusal } from "../sidebar-request";
import type { ConnectorService } from "./connector-service";
import { type Connector, ConnectorFailure } from "./types";

const PATH = /^\/api\/connectors(?:\/([^/]+)(?:\/([^/]+))?)?$/;
const MAXIMUM_BYTES = 16 * 1024;

/** Answers the connector routes. */
export class ConnectorRoutes {
  constructor(private readonly service: ConnectorService) {}

  /** The answer, or undefined for another route. */
  async handle(
    request: Request,
    url: URL,
    caller: Caller,
  ): Promise<Response | undefined> {
    const match = PATH.exec(url.pathname);
    if (!match) return undefined;
    const [, key, tool] = match;
    try {
      if (!key)
        return request.method === "GET"
          ? json(await this.service.list())
          : ConnectorRoutes.#wrongMethod();
      if (tool) return await this.#call(request, key, tool);
      const connector = this.service.find(key);
      if (!connector)
        return refusal(404, "not_in_manifest", "no such connector");
      return await this.#change(request, url, connector, caller);
    } catch (error) {
      if (error instanceof ConnectorFailure)
        return refusal(502, error.code, error.message);
      // The message could name what was being saved, so only its kind is logged.
      console.error(
        "connector failed",
        error instanceof Error ? error.name : "unknown error",
      );
      return refusal(500, "tool_error", "the server could not do that");
    }
  }

  /** Only a person changes a sign-in, and only from this server's own page. */
  async #change(
    request: Request,
    url: URL,
    connector: Connector,
    caller: Caller,
  ) {
    if (request.method !== "PUT" && request.method !== "DELETE")
      return ConnectorRoutes.#wrongMethod();
    if (caller.kind !== "person")
      return refusal(
        403,
        "not_granted",
        "open Atlas at its Tailscale address to change a sign-in",
      );
    if (request.headers.get("sec-fetch-site") !== "same-origin")
      return refusal(403, "not_granted", "use the Settings screen for this");
    if (request.method === "DELETE" && url.searchParams.has("waiting")) {
      this.service.cancel(connector);
      return json({ cancelled: true });
    }
    if (request.method === "DELETE") {
      await this.service.disconnect(connector);
      return json({ connected: false });
    }
    const read = await ConnectorRoutes.#body(request);
    if ("refused" in read) return read.refused;
    const result = await this.service.connect(connector, read.values);
    return json(
      typeof result === "string"
        ? { connected: true, account: result }
        : { connected: false, confirm: result },
    );
  }

  async #call(request: Request, name: string, tool: string) {
    if (request.method !== "POST") return ConnectorRoutes.#wrongMethod();
    const read = await ConnectorRoutes.#body(request);
    if ("refused" in read) return read.refused;
    const answer = await this.service.call(
      decodeURIComponent(name),
      decodeURIComponent(tool),
      read.values,
    );
    return answer === undefined
      ? refusal(404, "not_in_manifest", "no connector has this tool")
      : json({ payload: answer });
  }

  static async #body(
    request: Request,
  ): Promise<{ values: Record<string, unknown> } | { refused: Response }> {
    const read = await readJson(request, MAXIMUM_BYTES);
    if ("refused" in read) return read;
    const { body } = read;
    if (typeof body !== "object" || body === null || Array.isArray(body))
      return {
        refused: refusal(400, "tool_error", "the body must be an object"),
      };
    return { values: body as Record<string, unknown> };
  }

  static #wrongMethod(): Response {
    return refusal(405, "tool_error", "that method is not used here");
  }
}
