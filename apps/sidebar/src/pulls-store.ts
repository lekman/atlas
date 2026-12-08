import type { Runtime } from "@atlas/runtime";
import {
  detailsKey,
  readPulls,
  type PullsDoc,
  type WorkItem,
} from "@atlas/ui/sidebar";
import { Failure } from "./failure";

/** A task's pull requests: read live through the local server, or the stored copy. */
export class PullsStore {
  /** The pull requests a task links to by hand. */
  static linked(t: WorkItem): string[] {
    return t.pullRequests ?? [];
  }

  /** Whether a task has anything to search for pull requests by. */
  static searchable(t: WorkItem): boolean {
    return Boolean(t.key || PullsStore.linked(t).length);
  }

  /** Where a task's copy is stored for other devices. */
  static key(t: WorkItem): string {
    return `prs/${detailsKey(t.ref ?? "")}`;
  }

  /**
   * A task's pull requests: asked of the local server, which searches GitHub
   * for the linked ones or the tracker key, and stored for other devices;
   * or else the stored copy.
   */
  static async load(
    runtime: Runtime,
    t: WorkItem,
  ): Promise<{ doc: PullsDoc; copy: boolean } | null> {
    if (!PullsStore.searchable(t) || !t.ref) return null;
    // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: devices without the local server fail here, and the stored copy answers instead
    const live = await runtime
      .call(
        "host:dashboard",
        "task_prs",
        {
          key: t.key ?? "",
          customer: t.customer,
          linked: PullsStore.linked(t),
        },
        { cache: false },
      )
      .then(readPulls)
      .catch(() => null);
    if (live) {
      await runtime
        .write(PullsStore.key(t), {
          ref: t.ref,
          prs: live.prs,
          fetchedAt: live.fetchedAt,
          linked: live.linked,
        })
        .catch((error: unknown) =>
          console.warn(
            "pull requests: a task's list was not stored",
            Failure.code(error),
          ),
        );
      return { doc: live, copy: false };
    }
    const copy = await runtime
      .read(PullsStore.key(t))
      .then(readPulls)
      .catch((error: unknown) => {
        console.warn(
          "pull requests: a stored list could not be read",
          Failure.code(error),
        );
        return null;
      });
    return copy ? { doc: copy, copy: true } : null;
  }
}
