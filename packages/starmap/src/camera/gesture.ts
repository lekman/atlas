import { type CameraNudge, TOUCH, type TouchPoint } from "./types";

/** Two fingers, in the order they landed. */
type Pair = readonly [TouchPoint, TouchPoint];

/** How two fingers moved: their spacing grew, and their midpoint went right and down, in pixels. */
interface Movement {
  spread: number;
  right: number;
  down: number;
}

type Channel = keyof Movement;

const CHANNELS: readonly Channel[] = ["spread", "right", "down"];

const STILL: Movement = { spread: 0, right: 0, down: 0 };

const gap = (pair: Pair) =>
  Math.hypot(pair[1].x - pair[0].x, pair[1].y - pair[0].y);

/**
 * Reads two fingers on the canvas as a camera nudge. Each step splits into
 * a pinch, the change in the fingers' spacing, which zooms; and a drag, the
 * movement of their midpoint, which orbits sideways and tilts up and down.
 * Each part waits out its own dead zone (see `TOUCH`) and then follows the
 * fingers until they lift. One finger, or a third, asks nothing. Pointer
 * samples go in as they arrive; the nudge comes out once a frame.
 */
export class TouchGesture {
  private readonly fingers = new Map<number, TouchPoint>();
  private start: Pair | null = null;
  private last: Pair | null = null;
  private readonly live = new Set<Channel>();
  private recent: Movement = STILL;
  private twoFingers = false;

  /** How the fingers moved from one pair of samples to the next. */
  static split(before: Pair, after: Pair): Movement {
    const middle = (pair: Pair) => ({
      x: (pair[0].x + pair[1].x) / 2,
      y: (pair[0].y + pair[1].y) / 2,
    });
    const [from, to] = [middle(before), middle(after)];
    return {
      spread: gap(after) - gap(before),
      right: to.x - from.x,
      down: to.y - from.y,
    };
  }

  /**
   * The parts that leave their dead zone now. `travel` is how far each has
   * moved since the fingers landed, and must reach `TOUCH.deadZone` pixels.
   * `recent` is how each has moved over the last few frames: it must be
   * moving, and by at least `TOUCH.share` of whichever other part moves
   * most. So a pinch's wobble stays still, and a drag after a pinch wakes
   * as soon as the pinch stops.
   */
  static awake(travel: Movement, recent: Movement): Channel[] {
    const size = (m: Movement, c: Channel) => Math.abs(m[c]);
    return CHANNELS.filter((c) => {
      const others = CHANNELS.filter((o) => o !== c);
      const most = Math.max(...others.map((o) => size(recent, o)));
      return (
        size(travel, c) >= TOUCH.deadZone &&
        size(recent, c) >= Math.max(TOUCH.moving, TOUCH.share * most)
      );
    });
  }

  /** Whether the touch going on now, or the last one, used two fingers, so the tap that ends it is not read as a pick. */
  get gestured(): boolean {
    return this.twoFingers;
  }

  /** A finger lands. A new touch starts from nothing; the second finger starts the gesture. */
  down(id: number, point: TouchPoint): void {
    if (this.fingers.size === 0) this.twoFingers = false;
    if (this.fingers.size >= 2) return;
    this.fingers.set(id, point);
    if (this.fingers.size < 2) return;
    this.start = this.last = this.pair();
    this.live.clear();
    this.recent = STILL;
    this.twoFingers = true;
  }

  /** A finger moves. Nothing changes until the next `step`, so both fingers of one frame count together. */
  move(id: number, point: TouchPoint): void {
    if (this.fingers.has(id)) this.fingers.set(id, point);
  }

  /**
   * The nudge the fingers ask for since the last step, on a canvas this
   * size, or null when they ask nothing. The view calls it once a frame:
   * a browser sends each finger's move as its own event, and one finger
   * read alone would look like a pinch.
   */
  step(size: { width: number; height: number }): CameraNudge | null {
    if (!this.start || !this.last) return null;
    const now = this.pair();
    const step = TouchGesture.split(this.last, now);
    const fade = (c: Channel) => this.recent[c] * TOUCH.memory + step[c];
    this.recent = {
      spread: fade("spread"),
      right: fade("right"),
      down: fade("down"),
    };
    const travel = TouchGesture.split(this.start, now);
    for (const c of TouchGesture.awake(travel, this.recent)) this.live.add(c);
    const before = gap(this.last);
    this.last = now;
    const rate = TOUCH.turn / Math.max(1, Math.min(size.width, size.height));
    const nudge: CameraNudge = {
      tilt: this.live.has("down") ? step.down * rate : 0,
      orbit: this.live.has("right") ? step.right * rate : 0,
      zoom: this.live.has("spread")
        ? Math.max(1, before) / Math.max(1, gap(now))
        : 1,
    };
    return nudge.tilt || nudge.orbit || nudge.zoom !== 1 ? nudge : null;
  }

  /** A finger lifts or the browser takes it back; with one left, the gesture ends. */
  up(id: number): void {
    this.fingers.delete(id);
    if (this.fingers.size < 2) this.start = this.last = null;
  }

  /** Forgets every finger, as when a mouse or pen takes over. */
  cancel(): void {
    this.fingers.clear();
    this.start = this.last = null;
    this.twoFingers = false;
  }

  /** The two fingers down, in the order they landed. */
  private pair(): Pair {
    const [a, b] = [...this.fingers.values()];
    return [a!, b!];
  }
}
