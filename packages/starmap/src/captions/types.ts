/** One announcement at the centre of the screen. */
export interface Caption {
  text: string;
  /** The real term under the themed words, for the accessible name. */
  detail?: string;
}

/** Where the caption on screen is in its life, and how far, 0 to 1. */
export interface CaptionFrame {
  caption: Caption;
  phase: "in" | "hold" | "out";
  progress: number;
  /** Scale: grows from 0.94 to 1 coming in, and to 1.06 going out. */
  scale: number;
  opacity: number;
}

/** Seconds a caption takes to fade in, and to fade out. */
export const CAPTION_FADE = 0.9;

/** Seconds a caption holds alone, and when another waits. */
export const CAPTION_HOLD: readonly [alone: number, crowded: number] = [
  4.2, 2.6,
];

/** At most this many wait; older ones are dropped. */
export const CAPTION_QUEUE = 3;
