import {
  beamKey,
  type ChatAnswering,
  type HerdrAnswer,
  HerdrAskForms,
  QuestionDrafts,
} from "@atlas/ui/console";
import type { WaitingItem } from "@atlas/ui/sidebar";

import type { BeamRow } from "./beam-rows";

/** What the chat needs of Beam to answer a terminal: its asks, and how Beam answers one. */
export interface BeamAnswering {
  rows: readonly BeamRow[] | null;
  answering: {
    /** The key of the ask an answer is on its way for. */
    pending: string | null;
    failed: string | null;
    answer(item: WaitingItem, given: HerdrAnswer): Promise<boolean>;
  };
}

/**
 * What a terminal waits on, for the chat's answer form. Beam already
 * holds every blocked terminal's question or permission prompt as an
 * ask, with the form the host's detail gives it, and answers one through
 * `herdr_answer`. The chat answers through the same ask, so the host
 * checks the same prompt still waits, Beam's row closes, and the
 * terminals are read again, exactly as when the answer is given in Beam.
 */
export class ChatQuestion {
  /** Beam's ask with a form for the terminal at `address`, or null. */
  static ask(
    rows: readonly BeamRow[] | null,
    address: string | null,
  ): BeamRow | null {
    if (!address) return null;
    return (
      rows?.find((r) => r.item.herdr?.address === address && r.form) ?? null
    );
  }

  /** How the chat answers it, or null when the terminal waits on nothing the form can answer. */
  static answering(
    beam: BeamAnswering,
    address: string | null,
  ): ChatAnswering | null {
    const row = ChatQuestion.ask(beam.rows, address);
    if (!row?.form) return null;
    const form = row.form;
    return {
      form,
      onSend: (replies) =>
        beam.answering.answer(row.item, HerdrAskForms.answer(form, replies)),
      pending: beam.answering.pending === beamKey(row.item),
      failed: beam.answering.failed,
      draft: QuestionDrafts.name(address, form.waiting),
    };
  }
}
