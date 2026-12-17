import { ConnectorForm, type ConnectorFormProps } from "./ConnectorForm";
import type { ConnectorChoice } from "./types";

export type {
  ConnectorChoice,
  ConnectorConfirmationStep,
  ConnectorField,
} from "./types";

/** Props of the Connections group in the console's settings. */
export interface ConnectorSettingsProps extends Pick<
  ConnectorFormProps,
  "onConnect" | "onDisconnect"
> {
  /** The services the server can sign in to. */
  connectors: ConnectorChoice[];
}

/**
 * The Connections group in the console's settings: one sign-in for each
 * service the Atlas server reads itself. What is typed here goes to the
 * server, which tries it and keeps it in its own Keychain, so nothing is
 * stored on this device.
 */
export function ConnectorSettings({
  connectors,
  onConnect,
  onDisconnect,
}: ConnectorSettingsProps) {
  return (
    <div className="console-settings">
      <fieldset className="console-settings-group">
        <legend className="console-label">Connections</legend>
        <p className="console-settings-sync">
          The Atlas server signs in to these services and keeps each sign-in in
          its own Keychain.
        </p>
        {connectors.map((connector) => (
          <ConnectorForm
            key={connector.id}
            connector={connector}
            onConnect={onConnect}
            onDisconnect={onDisconnect}
          />
        ))}
      </fieldset>
    </div>
  );
}
