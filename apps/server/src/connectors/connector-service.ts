import { Credentials } from "./credentials";
import {
  type Connector,
  ConnectorFailure,
  type ConnectorState,
  type Credential,
  type CredentialStore,
  type Send,
} from "./types";

/** The connectors, with the credentials they sign in with. */
export class ConnectorService {
  readonly #credentials: Credentials;

  constructor(
    private readonly connectors: Connector[],
    store: CredentialStore,
    private readonly send: Send = (url, init) => fetch(url, init),
  ) {
    this.#credentials = new Credentials(store);
  }

  /** The names the pages call the connectors with tools by. */
  names(): string[] {
    return [...new Set(this.connectors.flatMap(({ serves }) => serves ?? []))];
  }

  /** The connector with this id. */
  find(id: string): Connector | undefined {
    return this.connectors.find((connector) => connector.id === id);
  }

  /** Every connector and whether it has a credential. */
  list(): Promise<ConnectorState[]> {
    return Promise.all(
      this.connectors.map(async (connector) => ({
        id: connector.id,
        name: connector.name,
        fields: connector.fields,
        connected: (await this.#credentials.read(connector.id)) !== undefined,
      })),
    );
  }

  /** Signs in with a new credential, and saves it only when that works. Returns the account's name. */
  async connect(
    connector: Connector,
    values: Record<string, unknown>,
  ): Promise<string> {
    const credential: Credential = {};
    for (const { name, label } of connector.fields) {
      const value = values[name];
      if (typeof value !== "string" || !value.trim())
        throw new ConnectorFailure("tool_error", `${label} is missing`);
      credential[name] = value.trim();
    }
    const account = await connector.check(credential, this.send);
    await this.#credentials.write(connector.id, credential);
    return account;
  }

  /** Deletes a connector's credential. */
  disconnect(connector: Connector): Promise<void> {
    return this.#credentials.remove(connector.id);
  }

  /**
   * Calls a tool by the name of the claude.ai connector that has it, with
   * the first sign-in that reaches what is asked about. Returns undefined
   * for a tool that no connector of that name has.
   */
  async call(
    name: string,
    tool: string,
    args: Record<string, unknown>,
  ): Promise<unknown> {
    const serving = this.connectors.filter(({ serves }) => serves === name);
    let connected = false;
    let failure: unknown;
    for (const connector of serving) {
      const credential = await this.#credentials.read(connector.id);
      if (!credential) continue;
      connected = true;
      try {
        const reaches = connector.reaches?.(args, credential, this.send);
        if (!((await reaches) ?? true)) continue;
      } catch (error) {
        // Another account may still reach it, so this one's failure waits.
        failure = error;
        continue;
      }
      return connector.call?.(tool, args, credential, this.send);
    }
    if (failure) throw failure;
    if (serving.length === 0) return undefined;
    throw new ConnectorFailure(
      "connect_in_settings",
      connected
        ? `No ${name} sign-in in Settings reaches this.`
        : `Connect ${name} in Settings.`,
    );
  }
}
