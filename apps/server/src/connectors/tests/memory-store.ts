import type { ConnectorId, Credential, CredentialStore } from "../types";

/** Credentials in memory for the specs, with a count of the reads. */
export class MemoryStore implements CredentialStore {
  readonly saved = new Map<ConnectorId, Credential>();
  reads = 0;

  async read(id: ConnectorId): Promise<Credential | undefined> {
    this.reads += 1;
    return this.saved.get(id);
  }

  async write(id: ConnectorId, credential: Credential): Promise<void> {
    this.saved.set(id, credential);
  }

  async remove(id: ConnectorId): Promise<void> {
    this.saved.delete(id);
  }
}
