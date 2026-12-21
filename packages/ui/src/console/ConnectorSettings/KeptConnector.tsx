import type { ConnectorChoice } from "./types";

/**
 * A service whose credential a person keeps outside Atlas. The server only
 * reads it there, so there is nothing to type and no button: the reader is
 * told where to put it.
 */
export function KeptConnector({
  name,
  connected,
  keptIn,
}: Pick<ConnectorChoice, "name" | "connected"> & { keptIn: string }) {
  return (
    <section className="console-connector" aria-label={name}>
      <div className="console-settings-row">
        <strong>{name}</strong>
        <span className="console-connector-state">
          {connected ? "Connected" : "Not connected"}
        </span>
      </div>
      <p className="console-settings-sync">
        {connected
          ? `Read from ${keptIn}. Change it there.`
          : `Put the key in ${keptIn}. Atlas reads it from there.`}
      </p>
    </section>
  );
}
