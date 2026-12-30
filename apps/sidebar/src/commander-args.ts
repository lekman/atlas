import type { AskAnswer, WaitingItem, WorkItem } from "@atlas/ui/sidebar";

import type { TrackerItem } from "./useCommander";

/** The arguments each Commander tool takes, built from a task, a tracker item or an ask. */
export class CommanderArgs {
  /** An id the local server, the inbox and Commander all use for one request. */
  static id(): string {
    return `dash-${globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`}`;
  }

  /** The task as a request carries it, so the relay, which has no Dashboard.md, can forward it. */
  static item(t: WorkItem): Record<string, string | null> {
    return {
      customer: t.customer,
      title: t.title,
      key: t.key ?? null,
      link: t.link ?? null,
      band: t.band ?? null,
      day: t.day ?? null,
    };
  }

  /** `commander_send`: where a task stands, or to dispatch it. */
  static send(
    item: WorkItem,
    action: "status" | "execute",
    id: string,
  ): Record<string, unknown> {
    return { ref: item.ref, action, id, item: CommanderArgs.item(item) };
  }

  /** `commander_plan` for a task. */
  static plan(item: WorkItem, id: string): Record<string, unknown> {
    return { id, ref: item.ref, item: CommanderArgs.item(item) };
  }

  /** `commander_plan` for a tracker item that has no task yet. */
  static tracker(item: TrackerItem, id: string): Record<string, unknown> {
    return {
      id,
      system: item.system,
      key: item.key,
      customer: item.customer,
      title: item.title,
      url: item.url ?? "",
      status: item.status ?? "",
      priority: item.priority ?? "",
    };
  }

  /** `commander_answer`: the ask, so Commander can find who asked, and the answer, both cut to size. */
  static answer(
    item: WaitingItem,
    ref: string,
    answer: AskAnswer,
    id: string,
  ): Record<string, unknown> {
    return {
      id,
      ref,
      ask: {
        kind: item.kind,
        ...(item.id ? { id: item.id } : {}),
        ...(item.ref ? { ref: item.ref } : {}),
        ...(item.worker ? { worker: item.worker } : {}),
        ...(item.customer ? { customer: item.customer } : {}),
        // Code points, as the host cuts the ask it matches an answer by.
        ask: Array.from(String(item.ask ?? ""))
          .slice(0, 300)
          .join(""),
        ...(item.title ? { title: item.title } : {}),
      },
      answer: {
        ...(answer.choice ? { choice: answer.choice.slice(0, 200) } : {}),
        ...(answer.answers ? { answers: answer.answers } : {}),
        ...(answer.always ? { always: true } : {}),
        ...(answer.text ? { text: answer.text.slice(0, 2000) } : {}),
      },
    };
  }
}
