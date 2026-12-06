import { beamKey, type ChatAnswering } from "@atlas/ui/console";
import type { AskAnswer, WaitingItem } from "@atlas/ui/sidebar";

import type { BeamRow } from "./beam-rows";

/** What the chat needs of Beam to answer a question: its asks, and how Beam answers one. */
export interface BeamAnswering {
  rows: readonly BeamRow[] | null;
  answering: {
    /** The key of the ask an answer is on its way for. */
    pending: string | null;
    failed: string | null;
    answer(item: WaitingItem, given: AskAnswer): Promise<boolean>;
  };
}

/**
 * The question a terminal waits on, for the chat's question card. Beam
 * already holds every blocked terminal's question as an ask, and answers
 * one through `herdr_answer`, which picks a choice by its label on the
 * terminal's screen or types an answer in the person's own words. The
 * chat answers through the same ask, so the host checks the same
 * question still waits, Beam's row closes, and the terminals are read
 * again, exactly as when the answer is given in Beam.
 */
export class ChatQuestion {
  /** Beam's ask for the question the terminal at `address` waits on, or null. */
  static ask(
    rows: readonly BeamRow[] | null,
    address: string | null,
  ): WaitingItem | null {
    if (!address) return null;
    return (
      rows?.find(
        (r) =>
          r.item.herdr?.address === address && r.item.herdr.mode === "question",
      )?.item ?? null
    );
  }

  /** How the chat answers that question, or null when the terminal waits on none. */
  static answering(
    beam: BeamAnswering,
    address: string | null,
  ): ChatAnswering | null {
    const ask = ChatQuestion.ask(beam.rows, address);
    if (!ask) return null;
    return {
      waiting: {
        question: ask.ask ?? "",
        options: (ask.options ?? []).map((o) => o.label),
      },
      onAnswer: (given) =>
        beam.answering.answer(ask, {
          ...(given.choice ? { choice: given.choice } : {}),
          ...(given.text ? { text: given.text } : {}),
        }),
      pending: beam.answering.pending === beamKey(ask),
      failed: beam.answering.failed,
    };
  }
}
