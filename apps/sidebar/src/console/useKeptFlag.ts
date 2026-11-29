import { useState } from "react";

import { ConsoleStorage } from "./console-storage";

/** A switch this device keeps, such as showing closed messages: read once, kept on every change. */
export function useKeptFlag(key: string): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(() => ConsoleStorage.readFlag(key));
  const set = (next: boolean) => {
    setOn(next);
    ConsoleStorage.keepFlag(key, next);
  };
  return [on, set];
}
