import type { ConnectorId, Credential, CredentialStore } from "./types";

/**
 * The credentials, read from the store once. Each connector's reads and
 * changes wait for the one before, so a slow read cannot bring back a
 * credential that was replaced or deleted meanwhile.
 */
export class Credentials {
  readonly #known = new Map<ConnectorId, Credential>();
  readonly #turns = new Map<ConnectorId, Promise<unknown>>();

  constructor(private readonly store: CredentialStore) {}

  /** A connector's credential, or undefined without one. */
  read(id: ConnectorId): Promise<Credential | undefined> {
    return this.#inTurn(id, async () => {
      if (this.store.live?.(id)) return this.store.read(id);
      const credential = this.#known.get(id) ?? (await this.store.read(id));
      if (credential) this.#known.set(id, credential);
      return credential;
    });
  }

  /**
   * Saves a credential, unless the signal says by then that the person gave
   * up. After a failure the store is read again, since it may hold either one.
   */
  write(
    id: ConnectorId,
    credential: Credential,
    signal?: AbortSignal,
  ): Promise<void> {
    return this.#inTurn(id, async () => {
      if (signal?.aborted) return;
      this.#known.delete(id);
      await this.store.write(id, credential);
      this.#known.set(id, credential);
    });
  }

  /** Saves a credential the service renewed, unless the one it renewed was changed meanwhile. */
  renew(id: ConnectorId, used: Credential, renewed: Credential): Promise<void> {
    return this.#inTurn(id, async () => {
      if (this.#known.get(id) !== used) return;
      this.#known.set(id, renewed);
      await this.store.write(id, renewed);
    });
  }

  /** Deletes a credential. */
  remove(id: ConnectorId): Promise<void> {
    return this.#inTurn(id, () => {
      this.#known.delete(id);
      return this.store.remove(id);
    });
  }

  #inTurn<T>(id: ConnectorId, work: () => Promise<T>): Promise<T> {
    const turn = (this.#turns.get(id) ?? Promise.resolve()).then(work);
    // The next one waits for this to end, however it ends; the caller gets the failure.
    this.#turns.set(id, Promise.allSettled([turn]));
    return turn;
  }
}
