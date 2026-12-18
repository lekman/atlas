import { type CameraNudge, DRAG, TOUCH, type TouchPoint } from "./types";

/**
 * Reads one pointer dragged across the canvas as a camera nudge: across
 * orbits the view around what it looks at, up and down tilts it, at the
 * rate of a two-finger drag. A mouse or pen with its main button and one
 * finger all count. The pointer stays still until it has moved
 * `DRAG.deadZone` pixels from where it went down, and those first pixels
 * are swallowed, so waking does not jump and a press without movement
 * asks nothing. Samples go in as they arrive; the nudge comes out once a
 * frame. A second pointer while one is held is ignored.
 */
export class PointerDrag {
  private id: number | null = null;
  private start: TouchPoint | null = null;
  private last: TouchPoint | null = null;
  private now: TouchPoint | null = null;
  private awake = false;

  /** Whether the pointer with this id is the one dragging. */
  holds(id: number): boolean {
    return this.id === id;
  }

  /** A pointer goes down. It starts a drag unless one is already held. */
  down(id: number, point: TouchPoint): void {
    if (this.id !== null) return;
    this.id = id;
    this.start = this.last = this.now = point;
    this.awake = false;
  }

  /** The held pointer moves. Nothing changes until the next `step`. */
  move(id: number, point: TouchPoint): void {
    if (this.holds(id)) this.now = point;
  }

  /**
   * The nudge the pointer asks for since the last step, on a canvas this
   * size, or null when it asks nothing.
   */
  step(size: { width: number; height: number }): CameraNudge | null {
    if (!this.start || !this.last || !this.now) return null;
    const now = this.now;
    if (!this.awake) {
      const travel = Math.hypot(now.x - this.start.x, now.y - this.start.y);
      if (travel < DRAG.deadZone) return null;
      this.awake = true;
      this.last = now;
      return null;
    }
    const right = now.x - this.last.x;
    const down = now.y - this.last.y;
    this.last = now;
    if (!right && !down) return null;
    const rate = TOUCH.turn / Math.max(1, Math.min(size.width, size.height));
    return { tilt: down * rate, orbit: right * rate, zoom: 1 };
  }

  /** The held pointer lifts, or the browser takes it back: the drag ends. */
  up(id: number): void {
    if (this.holds(id)) this.cancel();
  }

  /** Ends any drag, as when a second finger lands and pinches. */
  cancel(): void {
    this.id = this.start = this.last = this.now = null;
    this.awake = false;
  }
}
