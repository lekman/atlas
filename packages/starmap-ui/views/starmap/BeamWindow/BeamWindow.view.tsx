import type { ReactNode } from "react";

import { Beams, type MapBeam } from "../beams";
import { Links } from "../links";

/** Props of a beam's details window. */
export type BeamWindowProps = Readonly<{
  beam: MapBeam;
  /** The needs-you colour, for the holding pattern's edge. */
  waiting: string;
  /** For how long the beam waited. */
  now: Date;
  /** How far above the bottom edge the window sits, in pixels: above the list, or above its pill. */
  bottom: number;
  /** The window's width as CSS, the same as the list's. */
  width: string;
  /** Called by the window's X; it closes the window only. */
  onClose(): void;
  /** The answer form. */
  children: ReactNode;
}>;

/** Text with only its http and https addresses as links; everything else stays plain text. */
function Linked({ text }: Readonly<{ text: string }>) {
  return Links.parts(text).map((part, i) =>
    part.href ? (
      <a
        key={i}
        href={part.href}
        target="_blank"
        rel="noopener noreferrer"
        style={{ color: "var(--text)" }}
      >
        {part.text}
      </a>
    ) : (
      part.text
    ),
  );
}

/**
 * One beam in its own window above the Beams list, or above the pill while
 * the list is collapsed. It shows who asks and where, the question as plain
 * text, the holding pattern's steps, and the answer form. Its X closes only
 * this window; picking another beam replaces what it shows.
 */
export function BeamWindow({
  beam,
  waiting,
  now,
  bottom,
  width,
  onClose,
  children,
}: BeamWindowProps) {
  return (
    <section
      aria-label="Beam details"
      style={{
        position: "absolute",
        left: 12,
        bottom,
        width,
        // Below the middle, where the Fleet panel ends, so its controls stay reachable.
        maxHeight: `max(160px, calc(50% - ${bottom}px))`,
        overflow: "auto",
        background: "var(--panel)",
        border: "1px solid var(--line)",
        borderRadius: 8,
        color: "var(--text)",
        font: "400 12px/1.4 var(--face-label)",
      }}
    >
      <header
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 10px",
          letterSpacing: "0.14em",
          textTransform: "uppercase",
        }}
      >
        <h2 style={{ flex: 1, minWidth: 0, margin: 0, font: "inherit" }}>
          {beam.asker} asks
        </h2>
        <button
          type="button"
          aria-label="Close beam details"
          onClick={onClose}
          style={{
            width: 24,
            height: 24,
            font: "inherit",
            color: "inherit",
            background: "none",
            border: "1px solid var(--line)",
            borderRadius: 4,
            cursor: "pointer",
          }}
        >
          ×
        </button>
      </header>
      <div style={{ display: "grid", gap: 8, padding: "0 10px 10px" }}>
        <p style={{ margin: 0, color: "var(--secondary)" }}>
          {Beams.meta(beam, now)}
        </p>
        <p style={{ margin: 0, fontSize: 13, overflowWrap: "anywhere" }}>
          <Linked text={beam.question} />
        </p>
        <div
          style={{
            borderLeft: `3px solid ${beam.holding ? waiting : "var(--line)"}`,
            paddingLeft: 10,
            overflowWrap: "anywhere",
          }}
        >
          <strong
            style={{ color: beam.holding ? waiting : "var(--secondary)" }}
          >
            {beam.holding ? "Holding pattern" : "Still working"}
          </strong>
          {beam.steps.length ? (
            <ol style={{ margin: "4px 0", paddingLeft: 20 }}>
              {beam.steps.map((step) => (
                <li key={step}>
                  <Linked text={step} />
                </li>
              ))}
            </ol>
          ) : null}
          <p style={{ margin: 0, color: "var(--secondary)" }}>{beam.note}</p>
        </div>
        {children}
      </div>
    </section>
  );
}
