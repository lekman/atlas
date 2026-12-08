import type { AtlasEvent, Dataset } from "@atlas/core";

import type { InspectorAction } from "../Inspector";
import { ShellLabels } from "./shell-labels";
import { ShellRecords } from "./shell-records";

/** What an inspector action reaches in the shell. */
interface ActionTargets {
  dataset: Dataset;
  fire(event: AtlasEvent): void;
  deselect(): void;
  openDetails(): void;
  toast(message: string): void;
  /** The app's own handler, which sends the action to the agent. */
  onAction?: ((action: InspectorAction, id: string) => void) | undefined;
}

/** What the inspector's buttons do in the shell. */
export class ShellActions {
  /**
   * The handler for the inspector's buttons. Details opens the details pane.
   * Answer records the question's answer as a decision and clears the
   * selection. Every other action shows a toast and goes to the app.
   */
  static handler(
    targets: ActionTargets,
  ): (kind: InspectorAction, id: string) => void {
    return (kind, id) => {
      if (kind === "answer") {
        const question = targets.dataset.questions.find(
          (candidate) => candidate.id === id,
        );
        if (question) {
          targets.fire(ShellRecords.answered(question));
          targets.deselect();
        }
      }
      if (kind === "details") {
        targets.openDetails();
        return;
      }
      targets.toast(ShellLabels.toasts[kind]);
      targets.onAction?.(kind, id);
    };
  }
}
