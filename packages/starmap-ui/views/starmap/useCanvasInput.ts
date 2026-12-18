import { type RefObject, useEffect } from "react";

import { CanvasInput } from "./canvas-input";
import type { Live } from "./live";

/**
 * The reader's mouse, fingers and wheel on the Star Map's canvas move the
 * running engine's 3D view (see `CanvasInput`). `moved` is called with
 * each nudge, after the engine has it; it is read when called, so a new
 * callback does not start listening again.
 */
export function useCanvasInput(
  canvas: RefObject<HTMLCanvasElement | null>,
  live: RefObject<Live | null>,
  moved?: RefObject<(() => void) | undefined>,
): void {
  useEffect(() => {
    if (!canvas.current) return;
    const listening = CanvasInput.listen(canvas.current, (nudge) => {
      live.current?.engine.nudge(nudge);
      moved?.current?.();
    });
    return () => listening.stop();
  }, [canvas, live, moved]);
}
