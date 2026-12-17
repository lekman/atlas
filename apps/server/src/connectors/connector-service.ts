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
    return this.connectors.filter(({ call }) => call).map(({ name }) => name);
  }

  /** The connector with this id, or the one the pages know by this name. */
  find(key: string): Connector | undefined {
    return this.connectors.find(({ id, name }) => id === key || name === key);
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

  /** Calls a tool, or returns undefined for one the connector does not have. */
  async call(
    connector: Connector,
    tool: string,
    args: Record<string, unknown>,
  ): Promise<unknown> {
    const credential = await this.#credentials.read(connector.id);
    if (!credential)
      throw new ConnectorFailure(
        "connect_in_settings",
        `Connect ${connector.name} in Settings.`,
      );
    return connector.call?.(tool, args, credential, this.send);
  }
}
