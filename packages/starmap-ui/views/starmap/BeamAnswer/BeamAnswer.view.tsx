// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import { type ReactNode, useId, useState } from "react";

import { BeamDecision } from "../BeamDecision";
import { BeamPager } from "../BeamPager";
import type { MapBeam } from "../beams";
import { ReadyAnswers } from "../ReadyAnswers";
import { HudShape } from "../hud";
import { HudControls } from "../hud-controls";

/** Props of a beam's answer form. */
export type BeamAnswerProps = Readonly<{
  beam: MapBeam;
  /** The beams in list order, for the arrows. */
  beams: readonly MapBeam[];
  /** The words in the answer box. */
  draft: string;
  /** Called as the answer box changes, or a ready answer fills it. */
  onDraft(text: string): void;
  /** An answer is on its way: Send waits. */
  pending: boolean;
  /** What happened to the last answer, in words, or null. */
  status: string | null;
  /** Called with the beam to show next, from the arrows. */
  onSelect(key: string): void;
  /** Called with the answer to send. */
  onSend(text: string): void;
  /** Copies the beam's reference; resolves whether it worked. */
  onCopy(): Promise<boolean>;
  /** The beam's own answer form, in place of the ready answers and the answer box. */
  form?: ReactNode;
}>;

const button = HudControls.button();

/**
 * A beam's answer: its ready answers, the answer box, and Send, Copy
 * reference and the arrows to the previous and next beam. A beam that
 * cannot be answered from the Map keeps Copy reference and the arrows. A
 * permission prompt takes only its buttons, Approve and Reject. A beam
 * with its own form, a terminal's question or prompt, shows that form.
 */
export function BeamAnswer({
  beam,
  beams,
  draft,
  onDraft,
  pending,
  status,
  onSelect,
  onSend,
  onCopy,
  form = null,
}: BeamAnswerProps) {
  const box = useId();
  const [copied, setCopied] = useState<string | null>(null);
  const copy = () =>
    void onCopy().then((ok) =>
      setCopied(ok ? "Copied the reference." : "The reference was not copied."),
    );
  const said = status ?? copied;
  const typed = beam.answerable && !beam.decision && !form;
  const ready = typed && Boolean(draft.trim()) && !pending;
  const send = (text: string) => {
    if (beam.answerable && text.trim() && !pending) onSend(text.trim());
  };
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {form}
      {beam.decision && beam.answerable && !form ? (
        <BeamDecision options={beam.options} pending={pending} onSend={send} />
      ) : null}
      {typed ? (
        <>
          <ReadyAnswers
            options={beam.options}
            draft={draft}
            onChoose={onDraft}
            onSend={send}
            disabled={pending}
          />
          <label htmlFor={box} style={HudShape.label}>
            Your answer
          </label>
          <textarea
            id={box}
            rows={3}
            value={draft}
            disabled={pending}
            maxLength={2000}
            placeholder="In your own words"
            onChange={(event) => onDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey))
                return;
              event.preventDefault();
              send(draft);
            }}
            style={{
              ...HudControls.field,
              minHeight: 64,
              lineHeight: 1.5,
              resize: "vertical",
            }}
          />
        </>
      ) : null}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 8,
        }}
      >
        {typed ? (
          <button
            type="button"
            aria-disabled={!ready || undefined}
            onClick={() => send(draft)}
            style={HudControls.primary(ready)}
          >
            {pending ? "Sending…" : "Send"}
          </button>
        ) : null}
        <button type="button" onClick={copy} style={button}>
          Copy reference
        </button>
        <BeamPager beams={beams} current={beam.key} onSelect={onSelect} />
      </div>
      {said ? (
        <p role="status" style={{ margin: 0, ...HudShape.quiet }}>
          {said}
        </p>
      ) : null}
    </div>
  );
}
