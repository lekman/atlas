import { type RefObject, useEffect } from "react";

import { CanvasInput } from "./canvas-input";
import type { Live } from "./live";

/**
 * The reader's mouse, fingers and wheel on the Star Map's canvas move the
 * running engine's 3D view (see `CanvasInput`).
 */
export function useCanvasInput(
  canvas: RefObject<HTMLCanvasElement | null>,
  live: RefObject<Live | null>,
): void {
  useEffect(() => {
    if (!canvas.current) return;
    const listening = CanvasInput.listen(canvas.current, (nudge) =>
      live.current?.engine.nudge(nudge),
    );
    return () => listening.stop();
  }, [canvas, live]);
}
