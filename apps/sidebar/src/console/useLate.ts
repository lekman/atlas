import { useEffect, useState } from "react";

/** How long a read may go unanswered before its list says so. */
const LATE_AFTER = 20000;

/**
 * Whether a read has gone 20 seconds with neither data nor a failure, so
 * its list never waits silently. Once late, it stays late.
 */
export function useLate(feed: { data: unknown; failure: unknown }): boolean {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (feed.data || feed.failure) return;
    const timer = setTimeout(() => setLate(true), LATE_AFTER);
    return () => clearTimeout(timer);
  }, [feed.data, feed.failure]);
  return late;
}
