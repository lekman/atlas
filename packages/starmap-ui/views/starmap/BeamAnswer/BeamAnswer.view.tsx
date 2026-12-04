import { useId, useState } from "react";

import { BeamDecision } from "../BeamDecision";
import { BeamPager } from "../BeamPager";
import type { MapBeam } from "../beams";
import { ReadyAnswers } from "../ReadyAnswers";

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
}>;

const button = {
  minHeight: 30,
  padding: "6px 10px",
  font: "inherit",
  color: "inherit",
  background: "none",
  border: "1px solid var(--line)",
  borderRadius: 4,
  cursor: "pointer",
} as const;

/**
 * A beam's answer: its ready answers, the answer box, and Send, Copy
 * reference and the arrows to the previous and next beam. A beam that
 * cannot be answered from the Map keeps Copy reference and the arrows. A
 * permission prompt takes only its buttons, Approve and Reject.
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
}: BeamAnswerProps) {
  const box = useId();
  const [copied, setCopied] = useState<string | null>(null);
  const copy = () =>
    void onCopy().then((ok) =>
      setCopied(ok ? "Copied the reference." : "The reference was not copied."),
    );
  const said = status ?? copied;
  const typed = beam.answerable && !beam.decision;
  const ready = typed && Boolean(draft.trim()) && !pending;
  const send = (text: string) => {
    if (beam.answerable && text.trim() && !pending) onSend(text.trim());
  };
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {beam.decision && beam.answerable ? (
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
          <label htmlFor={box} style={{ color: "var(--secondary)" }}>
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
              ...button,
              minHeight: 64,
              resize: "vertical",
              cursor: "text",
              background: "var(--map-ground, #060a12)",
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
            style={{
              ...button,
              background: ready ? "var(--text)" : "none",
              color: ready ? "var(--map-ground, #060a12)" : "var(--secondary)",
            }}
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
        <p role="status" style={{ margin: 0, color: "var(--secondary)" }}>
          {said}
        </p>
      ) : null}
    </div>
  );
}
