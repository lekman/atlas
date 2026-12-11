import { PlanetDesigns } from "../designs";
import { type Fleet, type Happening, ShipPlaces } from "../fleet";
import type { Vector } from "../types";
import { Vectors } from "../vectors";
import { Draw } from "./draw";
import {
  BEAM_LIFE,
  type BeamDraw,
  type BeamEnd,
  type BeamKind,
  OUTSIDE_BEAMS,
} from "./types";

/** One beam in flight: its kind, its ends, when it was sent, and for a message the client each ship was at. */
interface Sent {
  kind: BeamKind;
  from: BeamEnd;
  to: BeamEnd;
  at: number;
  systemsThen?: readonly [string | undefined, string | undefined];
}

/** Where each body is in one frame, by id. */
export interface Places {
  ships: ReadonlyMap<string, Vector>;
  tasks: ReadonlyMap<string, Vector>;
  systems: ReadonlyMap<string, Vector>;
  /** The client each ship is at, by ship id. */
  shipSystems?: ReadonlyMap<string, string>;
}

/**
 * The beams in flight. A message runs from ship to ship for as long as
 * the reader set, one beam for each pair of ships, and drops when either
 * ship moves to another client. An outside event
 * comes down from deep space onto its task's rock or its client's star,
 * from a point high above it that the event's key sets, so the same event
 * always comes from the same side. At most a few outside beams are live at
 * once; a new one takes the place of the oldest.
 */
export class LiveBeams {
  private sent: Sent[] = [];

  /** `messageLife` is how many seconds a message beam stays, read when it is needed. */
  constructor(private readonly messageLife: () => number = () => BEAM_LIFE) {}

  /** Sends the beam a happening asks for, at `now`; most happenings ask for none. `fleet` says which client each ship is at. */
  add(happening: Happening, now: number, fleet?: Fleet): void {
    const systemOf = (id: string) => {
      const ship = fleet?.ships.get(id);
      return ship && fleet ? ShipPlaces.systemOf(fleet.ships, ship) : undefined;
    };
    this.expire(now);
    if (happening.kind === "departed" && happening.interstellar)
      this.sent = this.sent.filter(
        (b) =>
          b.kind !== "message" ||
          (b.from.id !== happening.ship && b.to.id !== happening.ship),
      );
    if (happening.kind === "beam") {
      const pair = new Set([happening.from, happening.to]);
      this.sent = this.sent.filter(
        (b) =>
          b.kind !== "message" || !(pair.has(b.from.id) && pair.has(b.to.id)),
      );
      this.sent.push({
        kind: "message",
        from: { kind: "ship", id: happening.from },
        to: { kind: "ship", id: happening.to },
        at: now,
        systemsThen: [systemOf(happening.from), systemOf(happening.to)],
      });
    }
    if (happening.kind !== "inbound") return;
    const outside = this.sent.filter((b) => b.kind === "outside");
    const over = outside.length - OUTSIDE_BEAMS.most + 1;
    const gone = new Set(outside.slice(0, Math.max(0, over)));
    this.sent = this.sent.filter((b) => !gone.has(b));
    const lift = LiveBeams.lift(happening.key);
    this.sent.push({
      kind: "outside",
      from: { ...happening.target, lift },
      to: happening.target,
      at: now,
    });
  }

  /** The beams live at `now`, each end where its body is; a beam whose body is gone is left out. */
  draw(now: number, places: Places, reducedMotion: boolean): BeamDraw[] {
    this.expire(now);
    this.sent = this.sent.filter((b) => !LiveBeams.jumped(b, places));
    return this.sent.flatMap((b) => {
      const from = LiveBeams.at(b.from, places);
      const to = LiveBeams.at(b.to, places);
      const age = now - b.at;
      const life = this.life(b);
      return from && to
        ? [
            {
              kind: b.kind,
              from,
              to,
              age,
              ...Draw.beam(age, reducedMotion, life),
            },
          ]
        : [];
    });
  }

  /** Where a beam end is: its body's place, raised by its lift. */
  static at(end: BeamEnd, places: Places): Vector | null {
    const body = places[`${end.kind}s`].get(end.id);
    if (!body) return null;
    return end.lift ? Vectors.add(body, end.lift) : body;
  }

  /** How far above its target an outside beam starts: straight up, and to the side by a hash of the event's key. */
  static lift(key: string): Vector {
    const hash = PlanetDesigns.hash(key);
    const side = (bits: number) =>
      ((bits / 0xffff) * 2 - 1) * OUTSIDE_BEAMS.side;
    return [side(hash & 0xffff), OUTSIDE_BEAMS.height, side(hash >>> 16)];
  }

  /** Whether either ship of a message has moved to another client since it was sent. */
  private static jumped(beam: Sent, places: Places): boolean {
    const [from, to] = beam.systemsThen ?? [];
    const now = places.shipSystems;
    if (!now) return false;
    const moved = (id: string, was: string | undefined) =>
      was !== undefined && now.has(id) && now.get(id) !== was;
    return moved(beam.from.id, from) || moved(beam.to.id, to);
  }

  /** How many seconds a beam lives. */
  private life(beam: Sent): number {
    return beam.kind === "message" ? this.messageLife() : BEAM_LIFE;
  }

  /** Drops the beams whose life is over at `now`. */
  private expire(now: number): void {
    this.sent = this.sent.filter((b) => now - b.at < this.life(b));
  }
}
