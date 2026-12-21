import { ConnectorForm, type ConnectorFormProps } from "./ConnectorForm";
import type { ConnectorChoice } from "./types";

export type {
  ConnectorChoice,
  ConnectorConfirmationStep,
  ConnectorField,
} from "./types";

/** Props of the Connections group in the console's settings. */
export interface ConnectorSettingsProps
  extends Pick<ConnectorFormProps, "onConnect" | "onCancel" | "onDisconnect"> {
  /** The services the server can sign in to. */
  connectors: ConnectorChoice[];
  /** Whether the server's list could not be read. */
  failed?: boolean;
  /** Reads the list again. */
  onRetry?(): void;
}

/**
 * The Connections group in the console's settings: one sign-in for each
 * service the Atlas server reads itself. What is typed here goes to the
 * server, which tries it and keeps it in its own Keychain, so nothing is
 * stored on this device. A key a person keeps in 1Password, as Jira's is,
 * is only read by the server and shows where it is kept.
 */
export function ConnectorSettings({
  connectors,
  failed = false,
  onRetry,
  onConnect,
  onCancel,
  onDisconnect,
}: ConnectorSettingsProps) {
  return (
    <div className="console-settings">
      <fieldset className="console-settings-group">
        <legend className="console-label">Connections</legend>
        <p className="console-settings-sync">
          The Atlas server signs in to these services. It keeps each sign-in in
          its own Keychain, or reads it from 1Password where that is shown.
        </p>
        {failed ? (
          <div className="console-settings-row">
            <p role="alert" className="console-field-error">
              The connections could not be read.
            </p>
            <button
              type="button"
              className="console-secondary"
              onClick={onRetry}
            >
              Try again
            </button>
          </div>
        ) : null}
        {connectors.map((connector) => (
          <ConnectorForm
            key={connector.id}
            connector={connector}
            onConnect={onConnect}
            onCancel={onCancel}
            onDisconnect={onDisconnect}
          />
        ))}
      </fieldset>
    </div>
  );
}
