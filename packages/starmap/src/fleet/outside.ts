import type { AtlasEvent } from "@atlas/core";

import type { Galaxy } from "../types";
import type { Happening, Landing } from "./types";

/** Sources that are Atlas's own, such as a usage limit or an idle agent: their signals do not come from outside. */
const OWN: ReadonlySet<string> = new Set(["claude", "atlas"]);

/**
 * Events from outside systems (GitHub, CI, a tracker, mail, a calendar).
 * Each lands on the first task it names that is on the map, or on its
 * client's star when it names none. One that concerns nothing on the map
 * draws nothing.
 */
export class OutsideEvents {
  /** The inbound happening for one event, or none when it is Atlas's own, of another type, or lands nowhere. */
  static apply(galaxy: Galaxy, event: AtlasEvent): Happening[] {
    const read = OutsideEvents.read(event);
    if (!read || OWN.has(read.source)) return [];
    const target = OutsideEvents.target(galaxy, read.ids, read.client);
    if (!target) return [];
    const systemId = OutsideEvents.systemOf(galaxy, target);
    return [
      {
        kind: "inbound",
        target,
        systems: systemId ? [systemId] : [],
        source: read.source,
        text: read.text,
        key: read.key,
      },
    ];
  }

  /** What a signal or an external event names, or null for any other event. */
  static read(event: AtlasEvent): {
    source: string;
    ids: readonly string[];
    client: string | null;
    text: string;
    key: string;
  } | null {
    if (event.type === "signal")
      return {
        source: event.source,
        ids: event.recordIds,
        client: event.client,
        text: event.text,
        key: event.key,
      };
    if (event.type === "external")
      return {
        source: event.source,
        ids: [event.recordId],
        client: null,
        text: event.text,
        key: `${event.source}:${event.recordId}:${event.text}`,
      };
    return null;
  }

  /** The first of `ids` that is a task on the map; otherwise the client's star; otherwise null. */
  static target(
    galaxy: Galaxy,
    ids: readonly string[],
    client: string | null,
  ): Landing | null {
    const task = ids.find((id) => galaxy.tasks.some((t) => t.id === id));
    if (task) return { kind: "task", id: task };
    if (client && galaxy.systems.some((s) => s.id === client))
      return { kind: "system", id: client };
    return null;
  }

  /** The system a landing is in, or null when it is no longer on the map. */
  static systemOf(galaxy: Galaxy, landing: Landing): string | null {
    if (landing.kind === "system") return landing.id;
    return galaxy.tasks.find((t) => t.id === landing.id)?.systemId ?? null;
  }
}
