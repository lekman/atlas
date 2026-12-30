import {
  askKey,
  type CommanderRequest,
  type WaitingItem,
} from "@atlas/ui/sidebar";

/** One ask's words, squashed, as the answer kept them in its title. */
function words(text: string | undefined): string {
  return (text ?? "").replace(/\s+/g, " ").trim();
}

/**
 * The answer sent for one ask. Only answers count, so a later status
 * request on the same task never brings an answered ask back. A task's
 * answer counts for the ask it answered: its title holds the ask's words,
 * so a new ask on the same task is not taken as answered. An answer kept
 * without a title counts for any ask on its task.
 */
export class AskAnswer {
  /** The newest answer to this ask, or null when none was sent. */
  static latest(
    records: Readonly<Record<string, CommanderRequest>>,
    item: WaitingItem,
  ): CommanderRequest | null {
    const key = askKey(item);
    if (!key) return null;
    const asked = words(item.ask ?? item.title);
    return (
      Object.values(records)
        .filter(
          (r) =>
            r.ref === key &&
            r.action === "answer" &&
            (item.kind !== "task" || !r.title || words(r.title) === asked),
        )
        .sort((a, b) =>
          String(b.requestedAt).localeCompare(String(a.requestedAt)),
        )[0] ?? null
    );
  }
}
