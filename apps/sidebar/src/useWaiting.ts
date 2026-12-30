import type { Runtime } from "@atlas/runtime";
import type { WaitingDoc } from "@atlas/ui/sidebar";
import { useEffect, useState } from "react";

import { type Feed, useFeed } from "./useFeed";
import { WaitingRefresh } from "./waiting-refresh";

/**
 * What waits on the operator, live from the local server with its stored
 * copy. It reads every minute while asks are open and every five minutes
 * otherwise, and again at once after an answer or a dismiss, as
 * `WaitingRefresh.notify` tells it.
 */
export function useWaiting(runtime: Runtime): Feed<WaitingDoc> {
  const [reads, setReads] = useState(0);
  useEffect(() => WaitingRefresh.subscribe(() => setReads((n) => n + 1)), []);
  const [open, setOpen] = useState(0);
  const feed = useFeed<WaitingDoc>(
    runtime,
    WaitingRefresh.feed(open),
    "The local dashboard server",
    // A new key starts the watch again: a read now, at the new interval.
    `${reads}:${open > 0}`,
  );
  const count = feed.data?.items.length ?? 0;
  useEffect(() => setOpen(count), [count]);
  return feed;
}
