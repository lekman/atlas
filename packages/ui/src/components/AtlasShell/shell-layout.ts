import type { Bounds, Camera } from "@atlas/worlds";

/** Where things sit on the screen: the clear map area, the viewport, the view to keep. */
export class ShellLayout {
  /**
   * The map left clear between the top bar, the log column and the HUD, or
   * above the sheet and the short log on a phone. A record flown to lands
   * in its middle.
   */
  static focusArea(shell: HTMLElement | null, isPhone: boolean): Bounds | null {
    const canvas = shell?.querySelector("canvas");
    if (!shell || !canvas) return null;
    const origin = canvas.getBoundingClientRect();
    const box = (selector: string) =>
      shell.querySelector(selector)?.getBoundingClientRect() ?? null;
    const bar = box(".atlas-bar");
    const hud = box(".atlas-hud");
    const log = box(".atlas-log-panel");
    const gap = 12;
    // The log is a column beside the map, except on a phone, where it is a
    // short box below it.
    const logBeside = !isPhone && log !== null;
    const below = box(".atlas-sheet") ?? (logBeside ? null : log);
    return {
      left: (logBeside ? log.right + gap : origin.left) - origin.left,
      top: (bar ? bar.bottom : origin.top) - origin.top,
      right: (hud ? hud.left - gap : origin.right) - origin.left,
      bottom: (below ? below.top - gap : origin.bottom) - origin.top,
    };
  }

  /** The shell's size, or nothing before it has been drawn. */
  static viewport(shell: HTMLElement | null): {
    width: number;
    height: number;
  } {
    return {
      width: shell?.clientWidth ?? 0,
      height: shell?.clientHeight ?? 0,
    };
  }

  /**
   * The map point in the middle of the shell, and the scale, to save for a
   * reload. Before the camera has moved, or before the shell has a size, the
   * view saved before is kept.
   */
  static savedView(
    camera: Camera | null,
    shell: HTMLElement | null,
    before: Camera | undefined,
  ): Camera | undefined {
    return camera && shell && shell.clientWidth > 0
      ? {
          x: (shell.clientWidth / 2 - camera.x) / camera.scale,
          y: (shell.clientHeight / 2 - camera.y) / camera.scale,
          scale: camera.scale,
        }
      : before;
  }
}
