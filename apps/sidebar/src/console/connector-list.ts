import type { ConnectorChoice } from "@atlas/ui/console/connector-settings";

/** What the Connections group shows. */
export interface ConnectorListState {
  connectors: ConnectorChoice[];
  /** Whether the last read failed, so an empty list does not pass for a server without connectors. */
  failed: boolean;
}

/**
 * The services the server can sign in to, kept up to date. Only the answer
 * to the newest read counts, because an older one can arrive later and hold
 * a state from before a change.
 */
export class ConnectorList {
  #state: ConnectorListState = { connectors: [], failed: false };
  #newest = 0;

  constructor(
    private readonly read: () => Promise<ConnectorChoice[]>,
    private readonly show: (state: ConnectorListState) => void,
  ) {}

  /** Reads the list. A failure keeps what was shown, and never rejects. */
  async refresh(): Promise<void> {
    this.#newest += 1;
    const mine = this.#newest;
    const next = await this.read().then(
      (connectors) => ({ connectors, failed: false }),
      () => ({ ...this.#state, failed: true }),
    );
    if (mine === this.#newest) this.#set(next);
  }

  /** Shows a change that the server has confirmed, then reads the list. */
  async changed(id: string, connected: boolean): Promise<void> {
    this.#set({
      ...this.#state,
      connectors: this.#state.connectors.map((connector) => {
        if (connector.id !== id) return connector;
        // A change settles a sign-in that waited, and what became of the last one.
        const { confirm: _confirm, failure: _failure, ...rest } = connector;
        return { ...rest, connected };
      }),
    });
    await this.refresh();
  }

  #set(state: ConnectorListState): void {
    this.#state = state;
    this.show(state);
  }
}
