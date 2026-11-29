import type { IntegrationInput } from "@atlas/ui/console";
import type { HostsDoc, WorklistDoc } from "@atlas/ui/sidebar";

/** What Shields reads about each integration: the worklist, the two syncs and the host statistics. */
export interface IntegrationSources {
  worklist: WorklistDoc | null;
  jiraSynced: string | null | undefined;
  eventsSynced: string | null | undefined;
  hosts: {
    data: HostsDoc | null;
    error: { text: string; tone: "warn" | "err" } | null;
  };
}

/** The integrations Shields lists, each with when it last synced and why it failed. */
export class Integrations {
  /** The task database, Jira, the calendars and the host statistics, in that order. */
  static of(sources: IntegrationSources): IntegrationInput[] {
    const { worklist, hosts } = sources;
    const database = worklist?.database;
    return [
      {
        id: "tasks",
        name: "Task database",
        syncedAt: worklist?.syncedAt ?? null,
        error:
          database && database.ok === false
            ? (database.error ?? "The task database did not answer")
            : null,
      },
      { id: "jira", name: "Jira", syncedAt: sources.jiraSynced ?? null },
      {
        id: "calendar",
        name: "Calendars",
        syncedAt: sources.eventsSynced ?? null,
      },
      {
        id: "hosts",
        name: "Host statistics",
        // The most recent host's last report.
        syncedAt:
          hosts.data?.hosts
            .map((h) => h.lastSeen ?? "")
            .sort()
            .at(-1) || null,
        error: hosts.error?.tone === "err" ? hosts.error.text : null,
      },
    ];
  }
}
