import { PlanetDesigns } from "../designs";
import type { Happening } from "../fleet";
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

/** One beam in flight: its kind, its ends, and when it was sent. */
interface Sent {
  kind: BeamKind;
  from: BeamEnd;
  to: BeamEnd;
  at: number;
}

/** Where each body is in one frame, by id. */
export interface Places {
  ships: ReadonlyMap<string, Vector>;
  tasks: ReadonlyMap<string, Vector>;
  systems: ReadonlyMap<string, Vector>;
}

/**
 * The beams in flight. A message runs from ship to ship. An outside event
 * comes down from deep space onto its task's rock or its client's star,
 * from a point high above it that the event's key sets, so the same event
 * always comes from the same side. At most a few outside beams are live at
 * once; a new one takes the place of the oldest.
 */
export class LiveBeams {
  private sent: Sent[] = [];

  /** Sends the beam a happening asks for, at `now`; most happenings ask for none. */
  add(happening: Happening, now: number): void {
    this.expire(now);
    if (happening.kind === "beam")
      this.sent.push({
        kind: "message",
        from: { kind: "ship", id: happening.from },
        to: { kind: "ship", id: happening.to },
        at: now,
      });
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
    return this.sent.flatMap((b) => {
      const from = LiveBeams.at(b.from, places);
      const to = LiveBeams.at(b.to, places);
      const age = now - b.at;
      return from && to
        ? [{ kind: b.kind, from, to, age, ...Draw.beam(age, reducedMotion) }]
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

  /** Drops the beams whose life is over at `now`. */
  private expire(now: number): void {
    this.sent = this.sent.filter((b) => now - b.at < BEAM_LIFE);
  }
}
