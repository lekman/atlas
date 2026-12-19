// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import {
  type Cast,
  CUT_IN,
  LADDER,
  SHOT_EXPIRY,
  SHOTS,
  type Shot,
} from "./types";

/**
 * Decides what the camera shows. Events queue shots; a queued shot takes
 * over once the current one has held its minimum, or after 8 seconds when
 * it matters more, and expires after 25 seconds unseen. A shot ends at its
 * maximum hold, and with nothing queued the director walks a ladder of
 * ship, planet and system shots. Scoped to one system, it never shows
 * anything that leaves it. Time is always passed in.
 */
export class CameraDirector {
  private queue: Array<{ shot: Shot; at: number }> = [];
  private current: { shot: Shot; since: number } | null = null;
  private rung = 0;
  private readonly turns = new Map<string, number>();

  /** Whether a shot stays inside the scope: one system, and never the whole galaxy. */
  static inScope(shot: Shot, scope: string | null): boolean {
    if (!scope) return true;
    return (
      shot.kind !== "galaxy" &&
      shot.systems.length > 0 &&
      shot.systems.every((s) => s === scope)
    );
  }

  /** Whether a shot is still in scope, by where its subject is now when the cast knows it. */
  static stillIn(shot: Shot, cast: Cast, scope: string | null): boolean {
    if (!CameraDirector.inScope(shot, scope)) return false;
    if (!scope) return true;
    const now = [...cast.ships, ...cast.planets].find(
      (s) => s.id === shot.subject,
    );
    return !now || now.systemId === scope;
  }

  /** Asks for a shot; one outside the scope is dropped at once. */
  ask(shot: Shot, now: number, scope: string | null): void {
    if (CameraDirector.inScope(shot, scope)) this.queue.push({ shot, at: now });
  }

  /** Drops queued shots that have expired or left the scope; runs every frame, whatever the view. */
  expire(now: number, cast: Cast, scope: string | null): void {
    this.queue = this.queue.filter(
      (q) =>
        now - q.at < SHOT_EXPIRY && CameraDirector.stillIn(q.shot, cast, scope),
    );
  }

  /** How many shots wait. */
  get waiting(): number {
    return this.queue.length;
  }

  /** The shot to show at `now`. */
  update(now: number, cast: Cast, scope: string | null): Shot | null {
    this.expire(now, cast, scope);
    if (this.current && !CameraDirector.stillIn(this.current.shot, cast, scope))
      this.current = null;
    const held = this.current
      ? now - this.current.since
      : Number.POSITIVE_INFINITY;
    const rules = this.current ? SHOTS[this.current.shot.kind] : null;
    const next = this.best();
    const cuts =
      next &&
      (!rules ||
        held >= rules.hold[0] ||
        (SHOTS[next.shot.kind].priority > rules.priority && held >= CUT_IN));
    if (cuts) {
      this.queue.splice(this.queue.indexOf(next), 1);
      this.current = { shot: next.shot, since: now };
    } else if (!rules || held >= rules.hold[1]) {
      const fallback = this.fallback(cast, scope);
      this.current = fallback ? { shot: fallback, since: now } : null;
    }
    return this.current?.shot ?? null;
  }

  /** The queued shot that matters most, the oldest first among equals. */
  private best(): { shot: Shot; at: number } | undefined {
    return [...this.queue].sort(
      (a, b) =>
        SHOTS[b.shot.kind].priority - SHOTS[a.shot.kind].priority ||
        a.at - b.at,
    )[0];
  }

  /** The next rung of the ladder that has a subject in scope. */
  private fallback(cast: Cast, scope: string | null): Shot | null {
    for (let tries = 0; tries < LADDER.length; tries++) {
      const rung = LADDER[this.rung++ % LADDER.length]!;
      const shot = this.pick(rung, cast, scope);
      if (shot) return shot;
    }
    return null;
  }

  /** A subject of one kind, taking turns through the cast. While any ship works, ship shots show only ships at work. */
  private pick(
    rung: (typeof LADDER)[number],
    cast: Cast,
    scope: string | null,
  ): Shot | null {
    if (rung === "galaxy")
      return scope
        ? null
        : { kind: "galaxy", subject: "", systems: [...cast.systems] };
    const pool =
      rung === "system"
        ? cast.systems.map((id) => ({ id, systemId: id }))
        : rung === "ship"
          ? cast.ships
          : cast.planets;
    const here = pool.filter((p) => !scope || p.systemId === scope);
    const working = here.filter((p) => "working" in p && p.working);
    const choices = working.length ? working : here;
    if (!choices.length) return null;
    const turn = this.turns.get(rung) ?? 0;
    this.turns.set(rung, turn + 1);
    const chosen = choices[turn % choices.length]!;
    const kind = rung === "ship" ? "ship-working" : rung;
    return { kind, subject: chosen.id, systems: [chosen.systemId] };
  }
}
