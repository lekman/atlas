import { useEffect, useState } from "react";

/** Whether the page is visible: true where there is no document, as on the server. */
const visibleNow = () =>
  typeof document === "undefined" || document.visibilityState !== "hidden";

/**
 * Whether the page is on screen. It turns false when the reader switches
 * tab, hides the window or locks the phone, so a read that only matters
 * while someone looks can stop.
 */
export function usePageVisible(): boolean {
  const [visible, setVisible] = useState(visibleNow);
  useEffect(() => {
    const change = () => setVisible(visibleNow());
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  return visible;
}
