import { ConnectorFailure, type Send } from "./types";

const TIMEOUT_MILLISECONDS = 20_000;

/** Reads JSON from a service, and turns its failures into words that hold nothing it sent back. */
export class Upstream {
  static async json(
    name: string,
    send: Send,
    url: string,
    init: RequestInit,
  ): Promise<unknown> {
    let response: Response;
    try {
      response = await send(url, {
        ...init,
        // A redirect could carry the credential to another site.
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MILLISECONDS),
      });
    } catch (cause) {
      // biome-ignore lint/style/useErrorCause: ConnectorFailure takes its code first, so the cause is the third argument
      throw new ConnectorFailure(
        "server_unavailable",
        `${name} did not answer`,
      );
    }
    if (response.status === 401 || response.status === 403)
      throw new ConnectorFailure(
        "connect_in_settings",
        `${name} refused the sign-in. Connect it again in Settings.`,
      );
    if (!response.ok)
      throw new ConnectorFailure(
        "tool_error",
        `${name} answered with status ${response.status}`,
      );
    try {
      return await response.json();
    } catch (cause) {
      // biome-ignore lint/style/useErrorCause: ConnectorFailure takes its code first, so the cause is the third argument
      throw new ConnectorFailure(
        "tool_error",
        `${name} did not answer with JSON`,
        { cause },
      );
    }
  }
}
