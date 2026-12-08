import type { SavedView } from "./types";

/** Where the view is read from and written to. */
type Store = () => Pick<Storage, "getItem" | "setItem">;

const browser: Store = () => window.sessionStorage;

/** What the reader is looking at, kept for this tab so a reload comes back to it. */
export class ShellSavedView {
  /** The session storage key the view is kept under. */
  static readonly key = "atlas.view";

  /** The view this tab saved, keeping only fields of the right shape. */
  static read(store: Store = browser): SavedView {
    try {
      const stored: unknown = JSON.parse(
        store().getItem(ShellSavedView.key) ?? "{}",
      );
      if (typeof stored !== "object" || stored === null) return {};
      const { selected, detailsOpen, view } = stored as Record<string, unknown>;
      const saved: SavedView = {};
      if (typeof selected === "string" && selected.length <= 200)
        saved.selected = selected;
      if (detailsOpen === true) saved.detailsOpen = true;
      if (typeof view === "object" && view !== null) {
        const { x, y, scale } = view as Record<string, unknown>;
        if (
          [x, y, scale].every((value) => Number.isFinite(value)) &&
          (scale as number) > 0
        )
          saved.view = {
            x: x as number,
            y: y as number,
            scale: scale as number,
          };
      }
      return saved;
    } catch (error) {
      // Blocked storage or an edited value: the view starts fresh.
      console.warn("Atlas could not read the saved view", error);
      return {};
    }
  }

  /** Keeps the view for this tab, when the browser allows storage. */
  static write(view: SavedView, store: Store = browser): void {
    try {
      store().setItem(ShellSavedView.key, JSON.stringify(view));
    } catch {
      // Blocked storage: the view simply starts fresh after a reload.
    }
  }
}
