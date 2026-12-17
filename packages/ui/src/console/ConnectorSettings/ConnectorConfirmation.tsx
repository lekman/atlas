import type { ConnectorConfirmationStep } from "./types";

/** Props of the step a reader takes on a service's own page. */
export interface ConnectorConfirmationProps {
  /** The service's name. */
  name: string;
  /** The code, and the page to type it on. */
  step: ConnectorConfirmationStep;
  /** The word on the button that gives up. */
  cancelLabel: string;
  /** Gives up waiting. */
  onCancel(): void;
}

/**
 * A sign-in that the reader finishes on the service's own page: the code
 * to type there, and a link that opens it. Atlas waits and notices by
 * itself, so there is no button to press afterwards.
 */
export function ConnectorConfirmation({
  name,
  step,
  cancelLabel,
  onCancel,
}: ConnectorConfirmationProps) {
  return (
    <section className="console-connector" aria-label={name}>
      <div className="console-settings-row">
        <strong>{name}</strong>
        <span className="console-connector-state">Waiting for you</span>
      </div>
      <p role="status">
        Type this code on the sign-in page: <code>{step.code}</code>
      </p>
      <div className="console-actions">
        <a
          className="console-primary"
          href={step.url}
          target="_blank"
          rel="noreferrer"
        >
          Open sign-in page
        </a>
        <button type="button" className="console-secondary" onClick={onCancel}>
          {cancelLabel}
        </button>
      </div>
    </section>
  );
}
