/** The parts of the private config the Star Map reads. */
export interface PlanetConfig {
  /** A client marked `company` is one of the operator's own companies. */
  clients: ReadonlyArray<{ key: string; company?: boolean }>;
  /** Fixed designs, by an agent's name (its home planet) or a planet's title. */
  planets?: Readonly<Record<string, string>>;
  /** Agent ids the Star Map draws as the carrier, such as the commander's. */
  carrierAgents?: readonly string[];
}

/**
 * What the private config tells the Star Map: fixed planet designs, keyed
 * by a main session's name or a planet's title, and which clients are the
 * operator's own companies. The names live only in the config, never in
 * this repository.
 */
export class PlanetChoices {
  /** Designs by agent name or planet title. */
  static of(config: PlanetConfig): Record<string, string> {
    return { ...config.planets };
  }

  /** The keys of clients the config marks as the operator's own companies. */
  static companies(config: PlanetConfig): string[] {
    return config.clients.filter((c) => c.company).map((c) => c.key);
  }

  /** The agent ids the config draws as the carrier. */
  static carriers(config: PlanetConfig): string[] {
    return [...(config.carrierAgents ?? [])];
  }
}
