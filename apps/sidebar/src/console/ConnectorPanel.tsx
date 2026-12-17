import {
  type ConnectorChoice,
  ConnectorSettings,
} from "@atlas/ui/console/connector-settings";
import { useContext, useEffect, useState } from "react";

import { Connectors } from "./connector-client";

/**
 * The Connections group on the page the Atlas server serves. It shows
 * nothing on any other page, or while the server has no services to sign
 * in to. The list is read again after each change.
 */
export function ConnectorPanel() {
  const client = useContext(Connectors);
  const [connectors, setConnectors] = useState<ConnectorChoice[]>([]);
  useEffect(() => {
    client?.list().then(setConnectors, () => setConnectors([]));
  }, [client]);
  if (!client || connectors.length === 0) return null;
  const refresh = async () => setConnectors(await client.list());
  return (
    <ConnectorSettings
      connectors={connectors}
      onConnect={async (id, values) => {
        const account = await client.connect(id, values);
        await refresh();
        return account;
      }}
      onDisconnect={async (id) => {
        await client.disconnect(id);
        await refresh();
      }}
    />
  );
}
