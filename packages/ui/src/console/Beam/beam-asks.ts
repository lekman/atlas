import { askKey, askText, type WaitingItem } from "../../sidebar/waiting/model";
import type { BeamRow } from "./types";

/** What the Beam list reads from its props: the search, the filter and the scope. */
export interface BeamFilter {
  scope: string | null;
  query: string;
  operator: string;
  showAnswered: boolean;
  systemName(client: string): string;
  answered(item: WaitingItem): string | null;
}

/** Which asks the Beam list shows, in what order, and who asks each. */
export class BeamAsks {
  /** An ask's key for selection: its task ref or `ask:<kind>:<id>`, else its words. */
  static key(item: WaitingItem): string {
    return askKey(item) ?? `ask:${item.kind}:${item.ask ?? ""}`;
  }

  /** Who asks: the worker for a Commander, Atlas or Herdr ask, else the task's owner or Commander. */
  static asker(item: WaitingItem): string {
    if (
      (item.kind === "commander" ||
        item.kind === "atlas" ||
        item.kind === "herdr") &&
      item.worker
    )
      return item.worker;
    return item.kind === "task" ? "The task's owner" : "Commander";
  }

  /**
   * Whether an ask matches the search words: every word in its question,
   * its asker (the worker, or the asker the list shows), its task or its
   * system.
   */
  static matches(
    row: BeamRow,
    query: string,
    operator: string,
    systemName: string,
  ): boolean {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const text = [
      askText(row.item, operator).ask,
      row.item.worker,
      BeamAsks.asker(row.item),
      row.item.title,
      systemName,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return words.every((w) => text.includes(w));
  }

  /** A group's name: the client's name, or "Other" when the ask names no client. */
  static groupName(
    client: string | null,
    systemName: (client: string) => string,
  ): string {
    return client ? systemName(client) : "Other";
  }

  /**
   * The asks in scope, the ones the search and the filter let through, how
   * many of them were answered and how many are hidden. An ask that names
   * no client is in every scope. A stale ask shows only in a search.
   */
  static visible(
    rows: readonly BeamRow[] | null,
    filter: BeamFilter,
  ): {
    inScope: BeamRow[];
    shown: BeamRow[];
    answered: number;
    hidden: number;
  } {
    const inScope = (rows ?? []).filter(
      (r) => !filter.scope || r.client === filter.scope || r.client === null,
    );
    const searching = filter.query.trim() !== "";
    const shown = inScope.filter(
      (r) =>
        (searching || !r.item.stale) &&
        (filter.showAnswered || !filter.answered(r.item)) &&
        BeamAsks.matches(
          r,
          filter.query,
          filter.operator,
          BeamAsks.groupName(r.client, filter.systemName),
        ),
    );
    return {
      inScope,
      shown,
      answered: inScope.filter((r) => filter.answered(r.item)).length,
      hidden: inScope.length - shown.length,
    };
  }

  /**
   * The asks by client, in the client order, then clients not in the order
   * by key, then asks that name no client (key ""). Each group is oldest first.
   */
  static groups(
    rows: readonly BeamRow[],
    clientOrder: readonly string[],
  ): [string, BeamRow[]][] {
    const groups = new Map<string, BeamRow[]>();
    for (const r of rows) {
      const key = r.client ?? "";
      groups.set(key, [...(groups.get(key) ?? []), r]);
    }
    const rank = (c: string) => {
      const i = clientOrder.indexOf(c);
      return c === "" ? clientOrder.length + 1 : i < 0 ? clientOrder.length : i;
    };
    const since = (r: BeamRow) => Date.parse(r.item.since ?? "") || 0;
    return [...groups.entries()]
      .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
      .map(([client, list]) => [
        client,
        [...list].sort((a, b) => since(a) - since(b)),
      ]);
  }
}

/** An ask's key for selection: its task ref or `ask:<kind>:<id>`, else its words. */
export const beamKey = BeamAsks.key;

/** Whether an ask matches the search words: every word in its question, asker, task or system. */
export const matchesAsk = BeamAsks.matches;
