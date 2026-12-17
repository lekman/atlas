import {
  type ConnectorChoice,
  ConnectorSettings,
} from "@atlas/ui/console/connector-settings";
import { useContext, useEffect, useState } from "react";

import { Connectors } from "./connector-client";

/** How often the list is read while a sign-in waits for the reader. */
const WAITING_MILLISECONDS = 3000;

/**
 * The Connections group on the page the Atlas server serves. It shows
 * nothing on any other page, or while the server has no services to sign
 * in to. The list is read again after each change, and every three seconds
 * while a sign-in waits for the reader on the service's own page.
 */
export function ConnectorPanel() {
  const client = useContext(Connectors);
  const [connectors, setConnectors] = useState<ConnectorChoice[]>([]);
  useEffect(() => {
    client?.list().then(setConnectors, () => setConnectors([]));
  }, [client]);
  const waiting = connectors.some(({ confirm }) => confirm);
  useEffect(() => {
    if (!client || !waiting) return;
    // A failed read changes nothing, so the next one tries again.
    const read = () => void client.list().then(setConnectors, () => undefined);
    const timer = setInterval(read, WAITING_MILLISECONDS);
    return () => clearInterval(timer);
  }, [client, waiting]);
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
