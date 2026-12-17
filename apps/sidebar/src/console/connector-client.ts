import type { ConnectorChoice } from "@atlas/ui/console/connector-settings";
import { createContext } from "react";

/** The Atlas server's connector routes, for the Connections group in Settings. */
export class ConnectorClient {
  constructor(private readonly send: typeof fetch) {}

  /** Each service the server can sign in to; none when connectors are off there. */
  async list(): Promise<ConnectorChoice[]> {
    const response = await this.send("/api/connectors");
    if (response.status === 404) return [];
    return (await ConnectorClient.#read(response)) as ConnectorChoice[];
  }

  /**
   * Signs in with these values. Returns the account's name, or null when
   * the reader finishes on the service's own page.
   */
  async connect(
    id: string,
    values: Record<string, string>,
  ): Promise<string | null> {
    const response = await this.send(`/api/connectors/${id}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(values),
    });
    const answer = await ConnectorClient.#read(response);
    return (answer as { account?: string }).account ?? null;
  }

  /** Gives up a sign-in that waits for the reader. A saved one stays. */
  async cancel(id: string): Promise<void> {
    await ConnectorClient.#read(
      await this.send(`/api/connectors/${id}?waiting`, { method: "DELETE" }),
    );
  }

  /** Deletes the sign-in. */
  async disconnect(id: string): Promise<void> {
    await ConnectorClient.#read(
      await this.send(`/api/connectors/${id}`, { method: "DELETE" }),
    );
  }

  /** The answer, or the server's own reason as an error. */
  static async #read(response: Response): Promise<unknown> {
    if (response.ok) return response.json();
    let reason = `The Atlas server answered with status ${response.status}`;
    if (response.headers.get("content-type")?.startsWith("application/json")) {
      const answer = (await response.json()) as { error?: unknown } | null;
      if (typeof answer?.error === "string") reason = answer.error;
    }
    throw new Error(reason);
  }
}

/** The page's client, or null on a page the Atlas server did not serve. */
export const Connectors = createContext<ConnectorClient | null>(null);
