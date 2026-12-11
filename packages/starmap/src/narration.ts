import type { Caption } from "./captions";
import type { Shot } from "./director";
import type { Happening } from "./fleet";

/**
 * What a happening means to the reader: the shot the camera should take and
 * the caption at the centre of the screen. The themed words come first;
 * the real term goes in the caption's detail, which is its accessible name.
 */
export class Narration {
  /** The shot a happening asks for, or null when the camera need not move. */
  static shot(happening: Happening): Shot | null {
    switch (happening.kind) {
      case "beam":
        return {
          kind: "beam",
          subject: `${happening.from}>${happening.to}`,
          systems: happening.systems,
        };
      case "departed":
        return {
          kind: happening.interstellar ? "ship-interstellar" : "ship-transit",
          subject: happening.ship,
          systems: happening.systems,
        };
      case "needs":
        return {
          kind: "ship-needs",
          subject: happening.ship,
          systems: happening.systems,
        };
      case "arrived":
        return {
          kind: "ship-working",
          subject: happening.ship,
          systems: happening.systems,
        };
      default:
        return null;
    }
  }

  /**
   * The caption for a happening, by the ships' names, or null for one that
   * needs no words. The detail names the agents. A ship that needs the
   * reader or is stuck has its agent in the text too, as it says who to help.
   */
  static caption(
    happening: Happening,
    nameOf: (ship: string) => string,
    agentOf: (ship: string) => string = nameOf,
  ): Caption | null {
    const both = (ship: string) =>
      nameOf(ship) === agentOf(ship)
        ? nameOf(ship)
        : `${nameOf(ship)} (${agentOf(ship)})`;
    switch (happening.kind) {
      case "beam":
        return {
          text: `Tight beam: ${nameOf(happening.from)} to ${nameOf(happening.to)}`,
          detail: `Message from ${agentOf(happening.from)} to ${agentOf(happening.to)}`,
        };
      case "departed":
        return {
          text: happening.interstellar
            ? `${nameOf(happening.ship)} on an interstellar burn`
            : `${nameOf(happening.ship)} under way`,
          detail: `${agentOf(happening.ship)} moves to new work`,
        };
      case "needs":
        return {
          text: `${both(happening.ship)} needs you`,
          detail: `Agent ${agentOf(happening.ship)} waits on you`,
        };
      case "blocked":
        return {
          text: `${both(happening.ship)} is blocked`,
          detail: `Agent ${agentOf(happening.ship)} is blocked`,
        };
      case "launched":
        return {
          text: `${nameOf(happening.ship)} launched`,
          detail: `Subagent ${agentOf(happening.ship)} started`,
        };
      default:
        return null;
    }
  }
}
