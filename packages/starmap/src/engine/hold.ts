import type { Pose } from "../camera";
import type { StarMapSettings } from "../settings";

/**
 * The reader's hold on the 3D view. With the camera "free" after the
 * reader moved it, the view freezes where it is. The hold belongs to the
 * 3D view of one scope: Chart view, another scope or another camera mode
 * ends it. A free camera nobody moved, as after a reload, does not freeze.
 */
export class CameraHold {
  private held: { pose: Pose; scope: string | null } | null = null;
  private grabbed = false;

  /** The frozen view, or null while there is none. */
  get pose(): Pose | null {
    return this.held?.pose ?? null;
  }

  /** The reader moved the 3D view, so a free camera may freeze. */
  grab(): void {
    this.grabbed = true;
  }

  /** Ends the hold when `settings` no longer keep it. True when it ended, so the next shot blends in from it. */
  check({ camera, view, scope }: StarMapSettings): boolean {
    if (!this.held) return false;
    if (camera === "free" && view === "3d" && scope === this.held.scope)
      return false;
    this.held = null;
    this.grabbed = false;
    return true;
  }

  /** Whether the view freezes now: the camera is free, and the reader moved it. */
  wants(settings: StarMapSettings): boolean {
    return settings.camera === "free" && (this.held !== null || this.grabbed);
  }

  /** Freezes `pose` in `scope`. True when it is a new hold, so the reader's adjustment starts again. */
  freeze(pose: Pose, scope: string | null): boolean {
    if (this.held?.pose === pose) return false;
    this.held = { pose, scope };
    this.grabbed = false;
    return true;
  }
}
