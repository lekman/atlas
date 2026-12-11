/** The longest name a ship may fly under. */
export const shipNameLimit = 60;

/**
 * An agent, or anything with one's fields, that may have named its ship.
 * The server lays the name over the agents it serves, so it is no part of
 * the stored model. It is a label on the Star Map only: the agent's `name`
 * stays its real name and its message address.
 */
export type WithShipName<A> = A & { shipName?: string };

/** Reads the name an agent chose for its ship. */
export class ShipName {
  /** The name of the agent's ship, or null when it chose none. */
  static of(agent: object): string | null {
    const name = (agent as WithShipName<object>).shipName;
    return typeof name === "string" && name ? name : null;
  }
}
