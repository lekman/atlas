import {
  MARKS,
  PANELS,
  type Panel,
  Settings,
  type StarMapSettings,
  type View,
} from "@atlas/starmap";
import type { StatusPalette } from "@atlas/starmap-scene";

/** How the Star Map screen starts and changes its settings. */
export class Screen {
  /**
   * The settings to open with: what was kept, or the defaults. On a narrow
   * screen with nothing kept, the panels start as pills, so the map shows.
   */
  static initial(kept: unknown, narrow: boolean): StarMapSettings {
    if (kept !== null && kept !== undefined) return Settings.parse(kept);
    const defaults = Settings.defaults();
    return narrow
      ? { ...defaults, collapsed: [...PANELS], detail: "low" }
      : defaults;
  }

  /** The settings with one panel collapsed, or expanded again. */
  static toggle(settings: StarMapSettings, panel: Panel): StarMapSettings {
    const collapsed = settings.collapsed.includes(panel)
      ? settings.collapsed.filter((p) => p !== panel)
      : [...settings.collapsed, panel];
    return { ...settings, collapsed };
  }

  /** The settings following a ship, or roaming again with none. */
  static follow(
    settings: StarMapSettings,
    ship: string | null,
  ): StarMapSettings {
    return { ...settings, camera: ship ? "pinned" : "auto", pinned: ship };
  }

  /**
   * The settings once the reader moved the 3D view while the director had
   * the camera: the camera goes free, and stays where the reader left it
   * until they follow a ship. Null when nothing changes: in Chart view,
   * with a pinned ship, or when it is free already.
   */
  static hold(settings: StarMapSettings): StarMapSettings | null {
    if (settings.view !== "3d" || settings.camera !== "auto") return null;
    return { ...settings, camera: "free" };
  }

  /**
   * The settings once the place a held camera froze on is gone, as when
   * the scope or the galaxy's layout changes: back on auto, so the
   * director frames the new place. Null when the camera was not held.
   */
  static release(settings: StarMapSettings): StarMapSettings | null {
    return settings.camera === "free" ? { ...settings, camera: "auto" } : null;
  }

  /** The settings in another view. Leaving the 3D view ends a hold on its camera. */
  static view(settings: StarMapSettings, view: View): StarMapSettings {
    if (view === settings.view) return settings;
    return { ...(Screen.release(settings) ?? settings), view };
  }

  /**
   * The settings following the ship whose beam opened, in 3D view only, so
   * the camera holds on it while the answer is written; null when nothing
   * changes.
   */
  static followBeam(
    settings: StarMapSettings,
    ship: string,
  ): StarMapSettings | null {
    if (settings.view !== "3d" || settings.pinned === ship) return null;
    return Screen.follow(settings, ship);
  }

  /** The legend's colours, as CSS: the marks, and the status hues for working and waiting. */
  static marks(palette: StatusPalette) {
    const css = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
    return {
      message: css(MARKS.message),
      working: palette.running,
      waiting: palette.waiting,
      outside: css(MARKS.outside),
      transit: css(MARKS.transit),
    };
  }
}
