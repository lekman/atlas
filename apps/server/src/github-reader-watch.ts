/**
 * Watches the gh-events folder, so a change is read soon after it happens
 * rather than on the next tick of the reader's timer.
 */
import { watch, type FSWatcher } from "node:fs";

/** The folder watcher and the read it has scheduled, if any. */
export interface Watching {
  watcher?: FSWatcher | undefined;
  soon?: ReturnType<typeof setTimeout> | undefined;
}

/**
 * Calls `poll` soon after a change in the folder, rather than on the next
 * tick of the timer. The timer still runs if watching fails.
 */
export function watchFolder(
  watching: Watching,
  directory: string,
  poll: () => void,
): void {
  if (watching.watcher) return;
  try {
    watching.watcher = watch(directory, () => {
      if (watching.soon !== undefined) return;
      watching.soon = setTimeout(() => {
        watching.soon = undefined;
        poll();
      }, 250);
    });
    watching.watcher.on("error", () => {
      watching.watcher?.close();
      watching.watcher = undefined;
    });
  } catch {
    watching.watcher = undefined;
  }
}

/** Stops the watcher and any read it has scheduled. */
export function stopWatching(watching: Watching): void {
  if (watching.soon !== undefined) clearTimeout(watching.soon);
  watching.soon = undefined;
  watching.watcher?.close();
  watching.watcher = undefined;
}
