import type { AgentStatus } from "@atlas/core";

import type { TaskPlace, Trip } from "../types";
import type { ShipKind } from "./ship-kind";

/** What a ship is doing, as the Star Map draws it. */
export type ShipMode =
  | "parked"
  | "transit"
  | "working"
  | "waiting"
  | "blocked"
  | "watching";

/** Where a ship is heading or holding: a task, a planet, or its star. */
export interface Target {
  kind: "task" | "planet" | "star";
  id: string;
  /**
   * For a task, the place a holding ship keeps after its task moved: the
   * ship stays where the rock was until it may leave.
   */
  place?: TaskPlace;
}

/** One ship: an Atlas agent. */
export interface Ship {
  id: string;
  /** The name it flies under: the one its agent chose, or the agent's own. */
  name: string;
  /** The agent's own name. */
  agentName: string;
  systemId: string;
  status: AgentStatus;
  mode: ShipMode;
  /** The items it works on, in order. */
  workingOn: string[];
  /** The planet it parks at between tasks, or null to park at its star. */
  home: string | null;
  /** Its place in the parking ring at its home. */
  slot: number;
  /** Where it holds or flies to. */
  target: Target;
  /** The trip under way, and when it started. */
  trip: { plan: Trip; startedAt: number } | null;
  /** The ship a craft stays beside when it has no work of its own. */
  parent: string | null;
  /** The kind of worker it is, which picks its hull. */
  kind: ShipKind;
}

/** What an outside event lands on: a task's rock, or a client's star when it names no task on the map. */
export interface Landing {
  kind: "task" | "system";
  id: string;
}

/** Something that happened, for the camera, the captions and the log. */
export type Happening =
  | { kind: "beam"; from: string; to: string; systems: string[]; text?: string }
  | {
      kind: "inbound";
      target: Landing;
      systems: string[];
      /** The outside system, such as `github` or `calendar`. */
      source: string;
      text: string;
      /** The event's own key, which sets where its beam comes from. */
      key: string;
    }
  | { kind: "departed"; ship: string; systems: string[]; interstellar: boolean }
  | { kind: "arrived"; ship: string; systems: string[] }
  | { kind: "needs"; ship: string; systems: string[] }
  | { kind: "blocked"; ship: string; systems: string[] }
  | {
      kind: "launched" | "returned";
      ship: string;
      parent: string | null;
      systems: string[];
    };

/**
 * The gap between parked ships, how far out the parking ring starts from a
 * planet's edge, and how far past a star's surface its own ring is measured
 * from, so a ship parked at a star sits 39 units off its surface.
 */
export const PARKING = { offset: 15, slot: 2.6, star: 24 } as const;

/** The mode a ship holds in once it is where its status sends it. */
export const HOLD: Readonly<Record<AgentStatus, ShipMode>> = {
  running: "working",
  watching: "watching",
  waiting: "waiting",
  blocked: "blocked",
  error: "blocked",
  idle: "parked",
};
