import {
  beamKey,
  herdrDoneAsks,
  herdrLive,
  HERDR_SYSTEM,
  type AgentRecord,
  type HerdrAskForm,
  HerdrAskForms,
  type HerdrTerminal,
} from "@atlas/ui/console";
import type { WaitingDoc, WaitingItem } from "@atlas/ui/sidebar";

/** One ask in Beam, with the client it belongs to; null for none. */
export interface BeamRow {
  item: WaitingItem;
  client: string | null;
  /** For a terminal on a question or a permission prompt it can read: the answer form. */
  form?: HerdrAskForm | null;
}

/** The ask a terminal holds: paused on a question or a prompt, or finished with items for the reader. */
const terminalAsk = (
  agent: AgentRecord,
  t: HerdrTerminal,
  client: string | null,
): BeamRow[] => {
  if (t.status === "blocked") {
    const b = t.blocked;
    const form = HerdrAskForms.of(b);
    return [
      {
        client,
        form,
        item: {
          kind: "herdr",
          id: t.address,
          worker: agent.name,
          ask: b?.question ?? b?.message ?? "Waiting in its terminal",
          options: (b?.kind === "permission" && !form
            ? ["Approve", "Reject"]
            : (b?.options ?? [])
          ).map((label) => ({ label })),
          herdr: {
            address: t.address,
            mode: b?.kind === "permission" ? "permission" : "question",
          },
        },
      },
    ];
  }
  const holding = herdrDoneAsks(t);
  if (!holding) return [];
  return [
    {
      client,
      item: {
        kind: "herdr",
        id: t.address,
        worker: agent.name,
        ask: `${holding.title}: ${holding.items.join(" · ")}`,
        ...(t.lastSaid?.at ? { since: t.lastSaid.at } : {}),
        herdr: { address: t.address, mode: "holding", items: holding.items },
      },
    },
  ];
};

/**
 * Beam holds every ask in one place: the asks that wait on the operator,
 * each with its client, and each Herdr terminal that waits on the reader.
 */
export class BeamRows {
  /**
   * The waiting asks with their clients: a task's own client, an Atlas
   * question's client when it names a real one, else `clientOf`. Null
   * while nothing has answered, and empty when the read failed.
   */
  static waiting(
    feed: { data: WaitingDoc | null; failure: unknown },
    clientOf: (item: WaitingItem) => string | null,
  ): BeamRow[] | null {
    if (feed.data)
      return feed.data.items.map((item) => ({
        item,
        client:
          item.kind === "task" ||
          (item.kind === "atlas" && item.customer && item.customer !== "other")
            ? (item.customer ?? null)
            : clientOf(item),
      }));
    return feed.failure ? [] : null;
  }

  /** An ask for each live Herdr terminal that waits on the reader. A terminal of its own space has no client. */
  static herdr(agents: readonly AgentRecord[] | null): BeamRow[] {
    return (agents ?? []).flatMap((a) =>
      herdrLive(a).flatMap((t) =>
        terminalAsk(a, t, a.customer === HERDR_SYSTEM ? null : a.customer),
      ),
    );
  }

  /**
   * Whether the asks are all in: the waiting asks were read with no source
   * failing, and the agents with their terminals answered. Only then is an
   * ask missing from the list gone, and not just unread.
   */
  static complete(
    waiting: WaitingDoc | null,
    agents: readonly AgentRecord[] | null,
  ): boolean {
    return waiting !== null && !waiting.errors?.length && agents !== null;
  }

  /** The addresses of the terminals that wait on a question or a prompt, for `QuestionDrafts.keep`. */
  static blocked(herdr: readonly BeamRow[]): string[] {
    return herdr.flatMap((r) =>
      r.item.herdr && r.item.herdr.mode !== "holding"
        ? [r.item.herdr.address]
        : [],
    );
  }

  /** Both lists together; null while neither has anything to show. */
  static all(
    waiting: readonly BeamRow[] | null,
    herdr: readonly BeamRow[],
  ): BeamRow[] | null {
    return waiting || herdr.length ? [...(waiting ?? []), ...herdr] : null;
  }

  /** The row with the key Beam selected, or null. */
  static find(rows: readonly BeamRow[] | null, key: string | null) {
    return rows?.find((r) => beamKey(r.item) === key) ?? null;
  }
}
