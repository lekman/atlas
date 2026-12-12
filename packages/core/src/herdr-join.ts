/** Where a Herdr terminal runs and what it is named, as the join reads it. */
export interface HerdrPlace {
  address: string;
  machine: string | null;
  space: string | null;
  folder: string | null;
  tab: string | null;
}

/** An agent as the join reads it: its id, its name and the host it runs on. */
export interface HerdrNamed {
  id: string;
  name: string;
  host: string;
}

/**
 * Which Atlas agent a Herdr terminal runs. A Herdr space is named after its
 * session, so a terminal belongs to the agent of the same name, ignoring
 * case and spacing. A space that holds several sessions names each in a
 * tab, so when no agent has the space's name, the terminal belongs to the
 * agent on its machine named after its tab. When two agents share the
 * name, the one on the terminal's machine wins, else the first that is
 * online, else the first. The console and the server both join this way.
 */
export class HerdrJoin {
  /** A name in lower case with its spacing collapsed. */
  static normal(text: string): string {
    return text.trim().replace(/\s+/g, " ").toLowerCase();
  }

  /** "Mac mini" and "mac-mini" are the same machine. */
  static sameMachine(host: string, machine: string | null): boolean {
    return (
      !!machine &&
      HerdrJoin.normal(host).replace(/[^a-z0-9]/g, "") ===
        machine.replace(/[^a-z0-9]/gi, "").toLowerCase()
    );
  }

  /** The name a terminal's space goes by: the space, else its folder, else its address. */
  static spaceName(terminal: HerdrPlace): string {
    return terminal.space ?? terminal.folder ?? terminal.address;
  }

  /** The agent a terminal runs, or undefined when no agent has its space's or its tab's name. */
  static agentFor<A extends HerdrNamed>(
    terminal: HerdrPlace,
    agents: readonly A[],
    online: (agent: A) => boolean,
  ): A | undefined {
    const namedAs = (name: string | null) =>
      name
        ? agents.filter(
            (a) => HerdrJoin.normal(a.name) === HerdrJoin.normal(name),
          )
        : [];
    const bySpace = namedAs(HerdrJoin.spaceName(terminal));
    const named = bySpace.length
      ? bySpace
      : namedAs(terminal.tab).filter((a) =>
          HerdrJoin.sameMachine(a.host, terminal.machine),
        );
    return (
      named.find((a) => HerdrJoin.sameMachine(a.host, terminal.machine)) ??
      named.find(online) ??
      named[0]
    );
  }
}
