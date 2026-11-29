import { useState } from "react";

import { ConsoleStorage } from "./console-storage";

/**
 * The system the console is narrowed to, shared by every section, and
 * whether the scope sheet is open. A pick from the sheet is kept on this
 * device; the Map narrows for the page only.
 */
export function useScope() {
  const [scope, setScope] = useState<string | null>(() =>
    ConsoleStorage.readText(ConsoleStorage.SCOPE),
  );
  const [picking, setPicking] = useState(false);
  return {
    scope,
    /** Narrows for this page only, as the Map does. */
    setScope,
    picking,
    setPicking,
    /** Narrows from the scope sheet: kept on this device, and the sheet closes. */
    pick: (next: string | null) => {
      setScope(next);
      ConsoleStorage.keepText(ConsoleStorage.SCOPE, next);
      setPicking(false);
    },
  };
}
