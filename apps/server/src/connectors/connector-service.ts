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
  /** Credentials read so far, so a poll does not start a process each time. */
  readonly #known = new Map<string, Credential>();

  constructor(
    private readonly connectors: Connector[],
    private readonly store: CredentialStore,
    private readonly send: Send = (url, init) => fetch(url, init),
  ) {}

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
        connected: (await this.#credential(connector)) !== undefined,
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
    await this.store.write(connector.id, credential);
    this.#known.set(connector.id, credential);
    return account;
  }

  /** Deletes a connector's credential. */
  async disconnect(connector: Connector): Promise<void> {
    await this.store.remove(connector.id);
    this.#known.delete(connector.id);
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
    for (const connector of serving) {
      const credential = await this.#credential(connector);
      if (!credential) continue;
      connected = true;
      const reaches = connector.reaches?.(args, credential, this.send) ?? true;
      if (await reaches)
        return connector.call?.(tool, args, credential, this.send);
    }
    if (serving.length === 0) return undefined;
    throw new ConnectorFailure(
      "connect_in_settings",
      connected
        ? `No ${name} sign-in in Settings reaches this.`
        : `Connect ${name} in Settings.`,
    );
  }

  async #credential(connector: Connector): Promise<Credential | undefined> {
    const known = this.#known.get(connector.id);
    if (known) return known;
    const stored = await this.store.read(connector.id);
    if (stored) this.#known.set(connector.id, stored);
    return stored;
  }
}
