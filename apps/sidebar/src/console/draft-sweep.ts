import { type HerdrDoc, QuestionDrafts } from "@atlas/ui/console";

/** What one read of Herdr's terminals says about the terminals behind drafts. */
export interface DraftReading {
  /** The addresses of the terminals that wait on a question or a prompt. */
  waiting: string[];
  /** Whether the read reached the terminal's machine, so a terminal missing from it is gone. */
  read(address: string): boolean;
}

/**
 * Drops the unsent answers of terminals that no longer wait, from a live
 * read of Herdr's terminals only. A stored snapshot may be older than the
 * form, so it drops nothing. A terminal counts as read only on this
 * computer or on a machine the read lists as connected, since `hc ls`
 * leaves out the terminals of a machine it cannot reach.
 */
export class DraftSweep {
  /** What the read says, or null when there is no live read. */
  static of(live: HerdrDoc | null): DraftReading | null {
    if (!live) return null;
    const reached = new Set(
      live.machines.filter((m) => m.state === "connected").map((m) => m.name),
    );
    if (live.local) reached.add(live.local);
    return {
      waiting: live.terminals
        .filter((t) => t.status === "blocked")
        .map((t) => t.address),
      read: (address) => reached.has(address.split("/")[0] ?? ""),
    };
  }

  /** Drops the drafts the live read shows are no longer waited on. */
  static run(live: HerdrDoc | null): void {
    const reading = DraftSweep.of(live);
    if (reading) QuestionDrafts.keep(reading.waiting, reading.read);
  }
}
