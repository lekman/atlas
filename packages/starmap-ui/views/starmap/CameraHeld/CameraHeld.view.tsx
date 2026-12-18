import { HudShape } from "../hud";
import { HudControls } from "../hud-controls";

/** Props of the line that says the reader holds the camera. */
export type CameraHeldProps = Readonly<{
  /** Called to hand the camera back to the director; without it there is no button. */
  onAuto?(): void;
}>;

/**
 * The line the Fleet panel shows while the reader holds the camera where
 * they moved it, beside Camera on auto, which hands it back to the
 * director in one step. The line is a status, so a screen reader hears it
 * when the camera is taken over.
 */
export function CameraHeld({ onAuto }: CameraHeldProps) {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 8,
      }}
    >
      <p role="status" style={{ margin: 0, flex: 1, ...HudShape.quiet }}>
        Camera held where you moved it.
      </p>
      {onAuto ? (
        <button
          type="button"
          onClick={onAuto}
          style={{ ...HudControls.button(), minHeight: 28 }}
        >
          Camera on auto
        </button>
      ) : null}
    </div>
  );
}
