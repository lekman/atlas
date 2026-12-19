/** JSON requests to the Atlas server, and the runtime error a failed one stands for. */

import type { ErrorCode, RuntimeError } from "../types";
import { ERROR_CODES } from "../types";
import type { ServerRequest } from "./types";

const known = new Set<string>(ERROR_CODES);

/** Sends requests to the Atlas server and reads its answers. */
export class ServerRequests {
  /** The runtime error a failed response stands for. */
  static async responseError(response: Response): Promise<RuntimeError> {
    let body: { code?: unknown; error?: unknown } = {};
    try {
      const parsed: unknown = await response.json();
      if (typeof parsed === "object" && parsed !== null)
        body = parsed as typeof body;
    } catch {
      // A body that is not JSON says nothing more than the status.
    }
    const message = typeof body.error === "string" ? body.error : undefined;
    const code: ErrorCode =
      typeof body.code === "string" && known.has(body.code)
        ? (body.code as ErrorCode)
        : response.status === 401 || response.status === 403
          ? "not_granted"
          : response.status === 404
            ? "not_in_manifest"
            : response.status === 503
              ? "server_unavailable"
              : "upstream_error";
    return { code, ...(message ? { message } : {}) };
  }

  /** Requests to the server at `base`, sent with `send`. */
  static create(base: string, send: typeof fetch): ServerRequest {
    return async (method, path, body) => {
      let response: Response;
      try {
        response = await send(`${base}${path}`, {
          method,
          headers:
            body === undefined ? {} : { "content-type": "application/json" },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
          credentials: "same-origin",
        });
      } catch {
        // biome-ignore lint/style/useErrorCause: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts) that callers read as data, and a cause would add a field they do not expect
        throw {
          code: "server_unavailable",
          message: "the Atlas server did not answer",
        } satisfies RuntimeError;
      }
      if (!response.ok) throw await ServerRequests.responseError(response);
      return response.json() as Promise<unknown>;
    };
  }
}
