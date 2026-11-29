/** The parts of the private config that fix Star Map designs. */
export interface PlanetConfig {
  clients: ReadonlyArray<{ key: string; planet?: string }>;
  /** Designs for single planets, by the planet's title or workstream id. */
  planets?: Readonly<Record<string, string>>;
}

/**
 * The Star Map designs the private config fixes: a client's `planet` for
 * every planet of that client, by the client's key, and `planets` by a
 * planet's title. The names live only in the config, never in this
 * repository.
 */
export class PlanetChoices {
  /** Designs by client key and planet title; a title wins over its client. */
  static of(config: PlanetConfig): Record<string, string> {
    return {
      ...Object.fromEntries(
        config.clients.flatMap((c) => (c.planet ? [[c.key, c.planet]] : [])),
      ),
      ...config.planets,
    };
  }
}
