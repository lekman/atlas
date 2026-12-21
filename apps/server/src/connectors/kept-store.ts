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

  read(id: ConnectorId): Promise<Credential | undefined> {
    return this.kept[id]?.() ?? this.saved.read(id);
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
