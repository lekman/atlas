import type { Runtime } from "@atlas/runtime";
import { type LogView, readLog } from "@atlas/ui/console";
import { useState } from "react";

import { useFeed } from "../useFeed";
import { FailureWords } from "./failure-words";
import { useLate } from "./useLate";

/**
 * The Log's state: four weeks of finished tasks from the dashboard host,
 * read every two minutes, so the haul on Missions keeps up with the day, and stored for the phone, with the list's view.
 */
export function useLogFeed(runtime: Runtime) {
  const feed = useFeed(
    runtime,
    {
      server: "host:dashboard",
      tool: "task_log",
      args: { days: 28 },
      path: "board/log",
      accept: readLog,
      watch: {
        refetchInterval: 2 * 60000,
        cache: { staleTime: 60000, gcTime: 86400000 },
      },
    },
    "The dashboard host",
  );
  // The log never waits silently: after 20 seconds without an answer, it says so.
  const late = useLate(feed);
  const [view, setView] = useState<LogView>("days");
  return {
    feed,
    /** The finished tasks: empty once the read failed or is late, null while it is read. */
    items: feed.data?.items ?? (feed.failure || late ? [] : null),
    note: FailureWords.feed(feed, late, "the log"),
    view,
    setView,
  };
}
