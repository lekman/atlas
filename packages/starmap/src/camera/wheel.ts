import { WHEEL, type WheelTurn } from "./types";

const UNIT: Readonly<Record<number, number>> = {
  0: 1,
  1: WHEEL.line,
  2: WHEEL.page,
};

/**
 * Reads the mouse wheel, or a trackpad pinch, as a factor on the camera's
 * distance, as a two-finger pinch is read: below 1 is nearer. Scrolling
 * up, or spreading two fingers on a trackpad, comes nearer.
 */
export class WheelZoom {
  /** The distance factor one wheel event asks for; 1 when it asks nothing. */
  static factor(turn: WheelTurn): number {
    const pixels = turn.deltaY * (UNIT[turn.deltaMode] ?? 1);
    const rate = turn.ctrlKey ? WHEEL.pinch : WHEEL.pixel;
    const power = Math.max(-WHEEL.most, Math.min(WHEEL.most, pixels * rate));
    return power ? Math.exp(power) : 1;
  }
}
