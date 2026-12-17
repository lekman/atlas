import { type FormEvent, useState } from "react";

import type { ConnectorChoice } from "./types";

/** Props of one service's sign-in. */
export interface ConnectorFormProps {
  /** The service, and whether it is connected. */
  connector: ConnectorChoice;
  /** Signs in with the typed values. Resolves with the account's name, and rejects with the reason. */
  onConnect(id: string, values: Record<string, string>): Promise<string>;
  /** Deletes the saved sign-in. Rejects with the reason. */
  onDisconnect(id: string): Promise<void>;
}

/**
 * One service: its state, the boxes it signs in with, and the buttons. A
 * saved value is never shown again, so a connected service shows empty
 * boxes only once the reader asks to replace it. The boxes are emptied as
 * soon as the sign-in works.
 */
export function ConnectorForm({
  connector,
  onConnect,
  onDisconnect,
}: ConnectorFormProps) {
  const { id, name, fields, connected } = connector;
  const [values, setValues] = useState<Record<string, string>>({});
  const [replacing, setReplacing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ text: "", failed: false });

  const run = async (work: () => Promise<string>) => {
    setBusy(true);
    setMessage({ text: "", failed: false });
    try {
      setMessage({ text: await work(), failed: false });
      setValues({});
      setReplacing(false);
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      setMessage({ text, failed: true });
    } finally {
      setBusy(false);
    }
  };
  const connect = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => `Signed in as ${await onConnect(id, values)}`);
  };
  const disconnect = () =>
    void run(async () => {
      await onDisconnect(id);
      return "The sign-in is deleted";
    });

  return (
    <form className="console-connector" aria-label={name} onSubmit={connect}>
      <div className="console-settings-row">
        <strong>{name}</strong>
        <span className="console-connector-state">
          {connected ? "Connected" : "Not connected"}
        </span>
      </div>
      {!connected || replacing
        ? fields.map((field) => (
            <label key={field.name} className="console-connector-field">
              <span>{field.label}</span>
              <input
                type={field.secret ? "password" : "text"}
                autoComplete="off"
                spellCheck={false}
                required
                value={values[field.name] ?? ""}
                onChange={(event) =>
                  setValues({ ...values, [field.name]: event.target.value })
                }
              />
            </label>
          ))
        : null}
      <div className="console-actions">
        {!connected || replacing ? (
          <button type="submit" className="console-primary" disabled={busy}>
            {busy ? "Signing in…" : "Connect"}
          </button>
        ) : (
          <button
            type="button"
            className="console-secondary"
            onClick={() => setReplacing(true)}
          >
            Replace sign-in
          </button>
        )}
        {connected ? (
          <button
            type="button"
            className="console-secondary"
            disabled={busy}
            onClick={replacing ? () => setReplacing(false) : disconnect}
          >
            {replacing ? "Cancel" : "Disconnect"}
          </button>
        ) : null}
      </div>
      <p
        role={message.failed ? "alert" : "status"}
        className={message.failed ? "console-field-error" : undefined}
      >
        {message.text}
      </p>
    </form>
  );
}
