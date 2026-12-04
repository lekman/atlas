import {
  CAPTION_FADE,
  CAPTION_HOLD,
  CAPTION_QUEUE,
  type Caption,
  type CaptionFrame,
} from "./types";

/**
 * The announcements at the centre of the screen, one at a time from a
 * queue: each fades in while growing from 94% to full size, holds 4.2
 * seconds (2.6 when another waits), then fades out while growing to 106%.
 * At most three wait, and the oldest is dropped. Time is always passed in.
 */
export class Captions {
  private readonly waiting: Caption[] = [];
  private current: { caption: Caption; since: number; hold: number } | null =
    null;

  /** Queues a caption, dropping the oldest waiting one when the queue is full. */
  announce(caption: Caption): void {
    this.waiting.push(caption);
    while (this.waiting.length > CAPTION_QUEUE) this.waiting.shift();
  }

  /** How many wait behind the one on screen. */
  get queued(): number {
    return this.waiting.length;
  }

  /** The caption to draw at `now`, in seconds, or null when none is showing. */
  frame(now: number): CaptionFrame | null {
    if (
      this.current &&
      now - this.current.since >= Captions.length(this.current.hold)
    )
      this.current = null;
    if (!this.current) {
      const next = this.waiting.shift();
      if (!next) return null;
      this.current = {
        caption: next,
        since: now,
        hold: this.waiting.length ? CAPTION_HOLD[1] : CAPTION_HOLD[0],
      };
    }
    // Another waits: shorten the hold to 2.6 s, but never so far that the
    // fade-out would already be over or skipped.
    const elapsed = now - this.current.since;
    if (this.waiting.length && elapsed < CAPTION_FADE + this.current.hold)
      this.current.hold = Math.min(
        this.current.hold,
        Math.max(CAPTION_HOLD[1], elapsed - CAPTION_FADE),
      );
    return Captions.at(
      this.current.caption,
      now - this.current.since,
      this.current.hold,
    );
  }

  /** Seconds a caption is on screen with a given hold. */
  static length(hold: number): number {
    return CAPTION_FADE + hold + CAPTION_FADE;
  }

  /** A caption's look `elapsed` seconds after it appeared. */
  static at(caption: Caption, elapsed: number, hold: number): CaptionFrame {
    if (elapsed < CAPTION_FADE) {
      const progress = elapsed / CAPTION_FADE;
      return {
        caption,
        phase: "in",
        progress,
        scale: 0.94 + 0.06 * progress,
        opacity: progress,
      };
    }
    if (elapsed < CAPTION_FADE + hold)
      return {
        caption,
        phase: "hold",
        progress: (elapsed - CAPTION_FADE) / hold,
        scale: 1,
        opacity: 1,
      };
    const progress = Math.min(
      1,
      (elapsed - CAPTION_FADE - hold) / CAPTION_FADE,
    );
    return {
      caption,
      phase: "out",
      progress,
      scale: 1 + 0.06 * progress,
      opacity: 1 - progress,
    };
  }
}
