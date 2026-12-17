import { ConnectorSettings } from "@atlas/ui/console/connector-settings";
import { useContext, useEffect, useMemo, useState } from "react";

import { Connectors } from "./connector-client";
import { ConnectorList, type ConnectorListState } from "./connector-list";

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
  const [{ connectors, failed }, setState] = useState<ConnectorListState>({
    connectors: [],
    failed: false,
  });
  const list = useMemo(
    () => client && new ConnectorList(() => client.list(), setState),
    [client],
  );
  useEffect(() => void list?.refresh(), [list]);
  const waiting = connectors.some(({ confirm }) => confirm);
  useEffect(() => {
    if (!list || !waiting) return;
    let timer: ReturnType<typeof setTimeout>;
    let left = false;
    // The next read starts after the last one ends, so a slow server's answers still show.
    const next = () => {
      if (left) return;
      timer = setTimeout(
        () => void list.refresh().then(next),
        WAITING_MILLISECONDS,
      );
    };
    next();
    return () => {
      left = true;
      clearTimeout(timer);
    };
  }, [list, waiting]);
  if (!client || !list || (connectors.length === 0 && !failed)) return null;
  return (
    <ConnectorSettings
      connectors={connectors}
      failed={failed}
      onRetry={() => void list.refresh()}
      onConnect={async (id, values) => {
        const account = await client.connect(id, values);
        await (account === null ? list.refresh() : list.changed(id, true));
        return account;
      }}
      onCancel={async (id) => {
        await client.cancel(id);
        await list.refresh();
      }}
      onDisconnect={async (id) => {
        await client.disconnect(id);
        await list.changed(id, false);
      }}
    />
  );
}
