import {
  type Connector,
  ConnectorFailure,
  type ConnectorId,
  type Credential,
  type CredentialStore,
} from "./types";

/** Reads a credential that a person keeps outside Atlas. */
export type KeptReader = () => Promise<Credential | undefined>;

/**
 * The Keychain for the credentials Settings saves, and the place a person
 * keeps the others in, read only. Atlas never writes or deletes those.
 */
export class KeptStore implements CredentialStore {
  constructor(
    private readonly saved: CredentialStore,
    private readonly kept: Partial<Record<ConnectorId, KeptReader>>,
  ) {}

  /**
   * A kept credential that cannot be read counts as none, so that one
   * failure leaves the other connectors listed. Only its kind is logged.
   */
  async read(id: ConnectorId): Promise<Credential | undefined> {
    const reader = this.kept[id];
    if (!reader) return this.saved.read(id);
    try {
      return await reader();
    } catch (error) {
      console.error(
        `the credential for ${id} could not be read`,
        error instanceof Error ? error.name : "unknown error",
      );
      return undefined;
    }
  }

  /** A kept credential is read again each time, so a key changed in its place counts at once. */
  live(id: ConnectorId): boolean {
    return this.kept[id] !== undefined;
  }

  write(id: ConnectorId, credential: Credential): Promise<void> {
    if (this.kept[id]) return KeptStore.#refused(id);
    return this.saved.write(id, credential);
  }

  remove(id: ConnectorId): Promise<void> {
    if (this.kept[id]) return KeptStore.#refused(id);
    return this.saved.remove(id);
  }

  /** Refuses Settings a change to a credential that a person keeps outside Atlas. */
  static refuseChange({ name, keptIn }: Connector): void {
    if (keptIn)
      throw new ConnectorFailure(
        "tool_error",
        `${name} is read from ${keptIn}. Change it there.`,
      );
  }

  static #refused(id: ConnectorId): Promise<never> {
    return Promise.reject(
      new Error(`Atlas only reads the credential for ${id}`),
    );
  }
}
