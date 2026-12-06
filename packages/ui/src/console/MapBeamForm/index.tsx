import type { WaitingItem } from "../../sidebar/waiting/model";
import {
  type HerdrAnswer,
  type HerdrAskForm,
  HerdrAskForms,
} from "../herdr-ask-form";
import { QuestionDrafts } from "../question-drafts";
import { QuestionForm } from "../QuestionForm";

/** What a beam's own answer form on the Map shows, and where its answer goes. */
export interface MapBeamFormProps {
  /** The ask behind the beam. */
  item: WaitingItem;
  /** The form for what its terminal waits on. */
  form: HerdrAskForm;
  /** An answer is on its way, so the form waits. */
  pending: boolean;
  /** Called with the answer, as Beam sends it. */
  onSend(answer: HerdrAnswer): void;
}

/**
 * A terminal's question or permission prompt in the Map's beam window:
 * the answer form Beam and the Terminal view use, in place of the beam's
 * answer box, so every question of a call and a permission prompt's own
 * rows are answered on the Map as anywhere else. What happened to the
 * answer shows on the window's own status line. The unsent answer is kept
 * by terminal and question, so it is still there after a look at another
 * beam.
 */
export function MapBeamForm({ item, form, pending, onSend }: MapBeamFormProps) {
  return (
    <QuestionForm
      key={form.waiting}
      draft={QuestionDrafts.name(item.herdr?.address, form.waiting)}
      questions={form.questions}
      other={form.other}
      label={`Answer ${item.worker ?? "the agent"}`}
      pending={pending}
      onSend={(replies) => onSend(HerdrAskForms.answer(form, replies))}
    />
  );
}
