import { type RefObject, useCallback, useEffect, useRef } from "react";

import type { Live } from "./live";
import { CanvasTouch, type Listening } from "./touch";

/**
 * Two-finger gestures on the Star Map's canvas move the running engine's
 * 3D view. Returns whether the last touch was such a gesture, so the tap
 * that ends it does not pick a ship.
 */
export function useCanvasTouch(
  canvas: RefObject<HTMLCanvasElement | null>,
  live: RefObject<Live | null>,
): () => boolean {
  const touch = useRef<Listening | null>(null);
  useEffect(() => {
    if (!canvas.current) return;
    const listening = CanvasTouch.listen(canvas.current, (nudge) =>
      live.current?.engine.nudge(nudge),
    );
    touch.current = listening;
    return () => {
      listening.stop();
      touch.current = null;
    };
  }, [canvas, live]);
  return useCallback(() => touch.current?.gestured() ?? false, []);
}
