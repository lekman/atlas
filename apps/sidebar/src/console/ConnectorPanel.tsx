import { ConnectorSettings } from "@atlas/ui/console/connector-settings";
import { useContext, useEffect, useMemo, useState } from "react";

import { Connectors } from "./connector-client";
import { ConnectorList, type ConnectorListState } from "./connector-list";

/**
 * The Connections group on the page the Atlas server serves. It shows
 * nothing on any other page, or while the server has no services to sign
 * in to. The list is read again after each change.
 */
export function ConnectorPanel() {
  const client = useContext(Connectors);
  const [{ connectors, failed }, setState] = useState<ConnectorListState>({
    connectors: [],
    failed: false,
  });
  const list = useMemo(
    () => client && new ConnectorList(() => client.list(), setState),
    [client],
  );
  useEffect(() => void list?.refresh(), [list]);
  if (!client || !list || (connectors.length === 0 && !failed)) return null;
  return (
    <ConnectorSettings
      connectors={connectors}
      failed={failed}
      onRetry={() => void list.refresh()}
      onConnect={async (id, values) => {
        const account = await client.connect(id, values);
        await list.changed(id, true);
        return account;
      }}
      onDisconnect={async (id) => {
        await client.disconnect(id);
        await list.changed(id, false);
      }}
    />
  );
}
