import {
  type Confirmation,
  ConnectorFailure,
  type Credential,
  type StartedSignIn,
} from "./types";

/** Takes what to save. The signal says whether the person gave up meanwhile. */
type Accept = (credential: Credential, signal: AbortSignal) => Promise<unknown>;

/** The sign-ins that wait for the person, one for each service at most. */
export class PendingSignIns {
  readonly #waiting = new Map<
    string,
    { confirm: Confirmation; stop: AbortController }
  >();
  readonly #failures = new Map<string, string>();

  /** What the Settings screen shows about a service's waiting sign-in. */
  state(id: string): { confirm?: Confirmation; failure?: string } {
    const confirm = this.#waiting.get(id)?.confirm;
    const failure = this.#failures.get(id);
    return { ...(confirm && { confirm }), ...(failure && { failure }) };
  }

  /** Waits for the person in the background, then hands over what to save. Returns what to show them. */
  start(
    id: string,
    { code, url, finish }: StartedSignIn,
    accept: Accept,
  ): Confirmation {
    this.stop(id);
    const stop = new AbortController();
    const confirm = { code, url };
    this.#waiting.set(id, { confirm, stop });
    void this.#wait(id, finish(stop.signal), accept, stop.signal);
    return confirm;
  }

  /** Forgets a service's waiting sign-in and its last failure. */
  stop(id: string): void {
    this.#waiting.get(id)?.stop.abort();
    this.#waiting.delete(id);
    this.#failures.delete(id);
  }

  async #wait(
    id: string,
    finished: Promise<Credential>,
    accept: Accept,
    signal: AbortSignal,
  ): Promise<void> {
    try {
      const credential = await finished;
      if (signal.aborted) return;
      await accept(credential, signal);
      if (!signal.aborted) this.stop(id);
    } catch (error) {
      if (signal.aborted) return;
      this.stop(id);
      // Only words written here are shown; another error could hold what was being saved.
      this.#failures.set(
        id,
        error instanceof ConnectorFailure
          ? error.message
          : "the server could not save the sign-in",
      );
    }
  }
}
