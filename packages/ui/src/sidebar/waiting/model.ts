// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
// biome-ignore-all lint/suspicious/noShadowRestrictedNames: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/logic-static-classes: baseline in architecture.json
/**
 * What waits on the operator, as the local server's `waiting_on_you` tool
 * sends it: blocked tasks whose waitingFor starts with the operator's name,
 * Commander requests that ask the operator, and Commander's own questions.
 */
import { formatDay } from "../format";
import type { WaitingDoc, WaitingItem } from "./types";

export {
  ANSWER_GRACE_MS,
  answeredView,
  answerOptions,
  askOptions,
  DISMISS_CHOICE,
  YES_NO_OPTIONS,
} from "./answers";
export type { AskOption, AskPart, WaitingDoc, WaitingItem } from "./types";

/** The sources that failed, by name, from `errors`. */
export function failedSources(errors: readonly string[] | undefined): string[] {
  return [
    ...new Set(
      (errors ?? []).map((e) => e.split(":")[0]!.trim()).filter(Boolean),
    ),
  ];
}

/** Whether a tool answer or a stored copy is a waiting document: an object with an items list. */
export function isWaitingDoc(value: unknown): value is WaitingDoc {
  return (
    typeof value === "object" &&
    value !== null &&
    Array.isArray((value as { items?: unknown }).items)
  );
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The ask itself, and the tooltip. A task's waitingFor loses the leading
 * name ("Tobias: approve the budget" → "Approve the budget"). A Commander
 * summary keeps what follows "<name> to" or "<name>:", and the whole
 * summary moves to the tooltip.
 */
export function askText(
  item: WaitingItem,
  operator: string,
): { ask: string; tooltip: string } {
  const raw = String(item.ask ?? "");
  const name = escape(operator);
  const fromCommander =
    item.kind === "commander"
      ? new RegExp(`\\b${name}\\s*(?:to\\b|:)\\s*(.+)$`, "i").exec(raw)
      : null;
  // "Tobias's go to …" and "your go to …" become "Your go to …"; then a
  // leading name or "you" with its colon is dropped.
  const owned = raw.replace(
    new RegExp(`^\\s*(?:${name}['’]s|your)\\s+`, "i"),
    "Your ",
  );
  const said = fromCommander
    ? fromCommander[1]!
    : owned.replace(
        new RegExp(`^\\s*(${name}|you)\\b\\s*[:,–-]?\\s*`, "i"),
        "",
      );
  // A task that waits on the operator's name alone says nothing more; its title does.
  const shown = said.trim() || item.title || "";
  return {
    ask: shown.charAt(0).toUpperCase() + shown.slice(1),
    tooltip: item.reason ?? (fromCommander ? raw : ""),
  };
}

/** The line under the ask: who asks, the task's title, since when. */
export function waitingSource(item: WaitingItem, clientName: string): string[] {
  const who =
    item.kind === "task"
      ? clientName
      : item.kind === "question"
        ? "Commander asks"
        : item.kind === "atlas"
          ? `Atlas · ${item.worker || "an agent"}`
          : item.kind === "herdr"
            ? `Herdr · ${item.worker || "an agent"} · ${item.herdr?.address ?? ""}`
            : `Commander · ${item.worker || "worker"}`;
  const since = item.since ? new Date(item.since) : null;
  return [
    who,
    ...(item.kind === "task" && item.title ? [item.title] : []),
    ...(since && !Number.isNaN(since.getTime())
      ? [`since ${formatDay(since)}`]
      : []),
  ];
}

/** The key an answer to this ask is kept under: the task's ref, or the ask's own id. */
export function askKey(item: WaitingItem): string | null {
  if (item.kind === "task") return item.ref ?? null;
  return item.id ? `ask:${item.kind}:${item.id}` : null;
}

/**
 * The line to paste into a session to discuss an ask: the task's reference
 * for a task, otherwise who asked and what.
 */
export function askReference(item: WaitingItem, operator: string): string {
  if (item.kind === "task" && item.title)
    return `Regarding task "${item.title}"${item.ref ? ` (${item.ref})` : ""}, which asks "${askText(item, operator).ask}": `;
  const who =
    item.kind === "commander" && item.worker
      ? `${item.worker}'s`
      : "Commander's";
  return `Regarding ${who} question "${askText(item, operator).ask}"${item.id ? ` (${item.id})` : ""}: `;
}
