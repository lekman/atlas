import type { Dataset } from "@atlas/core";
import type { BeamFeed, MapBeam } from "@atlas/starmap-ui";

import type { AskAnswer } from "../sidebar/AskForm";
import {
  answerOptions,
  askText,
  type WaitingItem,
} from "../sidebar/waiting/model";
import { type BeamRow, beamKey } from "./Beam";

/** What the console hands the Map's Beams: its asks, whether every source answered, and the same answer calls Beam uses. */
export interface MapBeamSource extends Pick<BeamFeed, "complete"> {
  /** The asks that wait and are not answered yet, or null before the host answered. */
  rows: readonly BeamRow[] | null;
  /** The operator's name, as asks address them. */
  operator: string;
  /** A client key's name. */
  systemName(client: string): string;
  /** The ask an answer is on its way for, by key. */
  pending: string | null;
  /** Why the last answer was not sent, in words. */
  failed: string | null;
  /** Sends an answer the way Beam does; resolves true once it went out. */
  answer(item: WaitingItem, answer: AskAnswer): Promise<boolean>;
  /** Copies an ask's reference; resolves whether it worked. */
  copy(item: WaitingItem): Promise<boolean>;
  now: Date;
}

/** A name in the form a session address takes: lower-case words joined by hyphens. */
const address = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");

/** Where the reply goes, and what the agent does while it waits. */
const noteOf = (item: WaitingItem, asker: string, holding: boolean) => {
  const herdr = item.herdr;
  if (herdr?.mode === "permission")
    return `It waits on a permission prompt in ${herdr.address}. Your answer picks its row there.`;
  if ((item.parts?.length ?? 0) > 1)
    return `It asks several things at once. Answer it ${herdr ? `in its terminal, ${herdr.address}` : "through your coordinating agent"}.`;
  if (herdr?.mode === "question")
    return `It paused mid-turn. Your answer goes into its prompt in ${herdr.address}.`;
  const to = herdr
    ? herdr.address
    : item.kind === "atlas" || item.kind === "commander"
      ? asker
      : "Commander";
  return holding
    ? `Its turn is over and it circles until you clear it. Your reply goes to ${to} as a new message.`
    : `It carries on with its task while it waits. Your reply goes to ${to}.`;
};

/** How the console's asks become the Map's beams, and how a beam's answer goes back. */
export class MapBeamRows {
  /**
   * The ship that asks, by Atlas agent id: the agent whose id, name, or id
   * without `session-` matches the asker in address form, as the server
   * counts an agent's open questions. Null when no agent on the Map matches.
   */
  static shipOf(worker: string | undefined, dataset: Dataset): string | null {
    if (!worker) return null;
    const named = (n: string) => address(n) === address(worker);
    const agent = dataset.agents.find(
      (a) =>
        !a.parentId &&
        [a.id, a.name, a.id.replace(/^session-/, "")].some(named),
    );
    return agent?.id ?? null;
  }

  /** One ask as a beam. A Herdr ask, or an agent that waits, holds; anything else is an aside. */
  static beam(row: BeamRow, dataset: Dataset, source: MapBeamSource): MapBeam {
    const { item } = row;
    const question = askText(item, source.operator).ask;
    const ship = MapBeamRows.shipOf(item.worker, dataset);
    const agent = dataset.agents.find((a) => a.id === ship);
    const clientOf = dataset.groups.find((g) => g.id === agent?.groupId);
    const asker =
      agent?.name ??
      item.worker ??
      (item.kind === "task" ? "The task's owner" : "Commander");
    const holding = item.kind === "herdr" || agent?.status === "waiting";
    const several = (item.parts?.length ?? 0) > 1;
    return {
      key: beamKey(item),
      ship,
      asker,
      system: row.client
        ? source.systemName(row.client)
        : (dataset.clients.find((c) => c.id === clientOf?.clientId)?.name ??
          "Other"),
      task:
        item.title ??
        dataset.items.find((i) => i.id === agent?.workingOn[0])?.title ??
        null,
      holding,
      since: item.since ?? null,
      question,
      steps: item.herdr?.items ?? [],
      note: noteOf(item, asker, holding),
      options: several ? [] : answerOptions(item, question).map((o) => o.label),
      answerable: !several,
      decision: item.herdr?.mode === "permission",
    };
  }

  /** The answer Beam would send for these words: a ready answer by its label, else the words. */
  static answerOf(
    item: WaitingItem,
    text: string,
    operator: string,
  ): AskAnswer {
    const options = answerOptions(item, askText(item, operator).ask);
    const picked = options.find((o) => o.label === text);
    if (!picked) return { text };
    return { choice: picked.label, ...(picked.always ? { always: true } : {}) };
  }

  /** The Map's beams and answer calls, from the console's asks and its own answer path. */
  static feed(source: MapBeamSource, dataset: Dataset): BeamFeed {
    const rows = source.rows ?? [];
    const itemOf = (key: string) =>
      rows.find((r) => beamKey(r.item) === key)?.item ?? null;
    return {
      beams: rows.map((r) => MapBeamRows.beam(r, dataset, source)),
      now: source.now,
      pending: source.pending,
      failed: source.failed,
      complete: source.complete,
      onSend: (key, text) => {
        const item = itemOf(key);
        if (!item) return Promise.resolve(false);
        return source.answer(
          item,
          MapBeamRows.answerOf(item, text, source.operator),
        );
      },
      onCopy: (key) => {
        const item = itemOf(key);
        return item ? source.copy(item) : Promise.resolve(false);
      },
    };
  }
}
