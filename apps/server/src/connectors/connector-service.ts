import { PendingSignIns } from "./pending-sign-ins";
import {
  type Confirmation,
  type Connector,
  ConnectorFailure,
  type ConnectorId,
  type ConnectorState,
  type Credential,
  type CredentialStore,
  type Send,
} from "./types";

/** The connectors, with the credentials they sign in with. */
export class ConnectorService {
  /** Credentials read so far, so a poll does not start a process each time. */
  readonly #known = new Map<string, Credential>();
  readonly #pending = new PendingSignIns();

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
        ...this.#pending.state(connector.id),
      })),
    );
  }

  /**
   * Signs in with a new credential, and saves it only when that works.
   * Returns the account's name, or what the person still has to do.
   */
  async connect(
    connector: Connector,
    values: Record<string, unknown>,
  ): Promise<string | Confirmation> {
    const credential: Credential = {};
    for (const { name, label } of connector.fields) {
      const value = values[name];
      if (typeof value !== "string" || !value.trim())
        throw new ConnectorFailure("tool_error", `${label} is missing`);
      credential[name] = value.trim();
    }
    this.#pending.stop(connector.id);
    if (!connector.begin) return this.#accept(connector, credential);
    const started = await connector.begin(credential, this.send);
    return this.#pending.start(connector.id, started, async (finished) => {
      await this.#accept(connector, finished);
    });
  }

  /** Deletes a connector's credential. */
  async disconnect(connector: Connector): Promise<void> {
    this.#pending.stop(connector.id);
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
        return connector.call?.(tool, args, credential, this.send, (renewed) =>
          this.#renew(connector.id, credential, renewed),
        );
    }
    if (serving.length === 0) return undefined;
    throw new ConnectorFailure(
      "connect_in_settings",
      connected
        ? `No ${name} sign-in in Settings reaches this.`
        : `Connect ${name} in Settings.`,
    );
  }

  async #accept(connector: Connector, credential: Credential): Promise<string> {
    const account = await connector.check(credential, this.send);
    await this.store.write(connector.id, credential);
    this.#known.set(connector.id, credential);
    return account;
  }

  /** Saves a renewed credential, unless the person changed the sign-in while it was renewed. */
  async #renew(id: ConnectorId, used: Credential, renewed: Credential) {
    if (this.#known.get(id) !== used) return;
    this.#known.set(id, renewed);
    await this.store.write(id, renewed);
  }

  async #credential(connector: Connector): Promise<Credential | undefined> {
    const known = this.#known.get(connector.id);
    if (known) return known;
    const stored = await this.store.read(connector.id);
    if (stored) this.#known.set(connector.id, stored);
    return stored;
  }
}
