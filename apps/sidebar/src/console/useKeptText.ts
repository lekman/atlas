import { useState } from "react";

import { ConsoleStorage } from "./console-storage";

/**
 * A text this device keeps, such as the agent open in Agents: read once,
 * kept on every change, and forgotten when set to null.
 */
export function useKeptText(
  key: string,
): [string | null, (value: string | null) => void] {
  const [value, setValue] = useState(() => ConsoleStorage.readText(key));
  const set = (next: string | null) => {
    setValue(next);
    ConsoleStorage.keepText(key, next);
  };
  return [value, set];
}
